import { BadGatewayException, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../config/env.validation.js';

const GRAPH_API = 'https://graph.facebook.com/v21.0';

export type ResetDelivery =
  { kind: 'log'; reason: string } | { kind: 'whatsapp'; to: string };

/** Digits only, with a leading 0 rewritten to Nigeria's country code. */
export function whatsappDestination(
  phone: string | null | undefined,
): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 15) return null;
  if (digits.startsWith('0') && digits.length === 11) {
    return `234${digits.slice(1)}`;
  }
  return digits;
}

export function resetDeliveryPlan(input: {
  phone: string | null;
  whatsappConfigured: boolean;
}): ResetDelivery {
  if (!input.whatsappConfigured) {
    return { kind: 'log', reason: 'WhatsApp is not configured' };
  }
  const to = whatsappDestination(input.phone);
  if (!to) {
    return { kind: 'log', reason: 'no WhatsApp number on the account' };
  }
  return { kind: 'whatsapp', to };
}

@Injectable()
export class WhatsappService {
  private readonly logger = new Logger(WhatsappService.name);

  constructor(private readonly configService: ConfigService<Env, true>) {}

  async deliverResetCode(input: {
    email: string;
    phone: string | null;
    code: string;
  }): Promise<void> {
    const plan = resetDeliveryPlan({
      phone: input.phone,
      whatsappConfigured: this.configured(),
    });
    if (plan.kind === 'log') {
      this.logger.log(
        `Password reset code for ${input.email} (${plan.reason}): ${input.code}`,
      );
      return;
    }

    await this.sendText(
      plan.to,
      `Your Terrava password reset code is ${input.code}. It expires in 15 minutes.`,
    );
    this.logger.log(
      `Password reset code sent on WhatsApp to ${maskPhone(plan.to)}`,
    );
  }

  private configured(): boolean {
    const token = this.configService.get('WHATSAPP_TOKEN', { infer: true });
    const phoneNumberId = this.configService.get('WHATSAPP_PHONE_NUMBER_ID', {
      infer: true,
    });
    return Boolean(token?.trim() && phoneNumberId?.trim());
  }

  private async sendText(to: string, body: string): Promise<void> {
    const token = this.configService
      .get('WHATSAPP_TOKEN', { infer: true })
      ?.trim();
    const phoneNumberId = this.configService
      .get('WHATSAPP_PHONE_NUMBER_ID', { infer: true })
      ?.trim();
    if (!token || !phoneNumberId) {
      throw new BadGatewayException('Could not send the reset code');
    }

    let response: Response;
    try {
      response = await fetch(`${GRAPH_API}/${phoneNumberId}/messages`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to,
          type: 'text',
          text: { preview_url: false, body },
        }),
      });
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      this.logger.error(`WhatsApp send failed: ${detail}`);
      throw new BadGatewayException('Could not send the reset code');
    }

    if (!response.ok) {
      const detail = await response.text();
      this.logger.error(`WhatsApp send failed (${response.status}): ${detail}`);
      throw new BadGatewayException('Could not send the reset code');
    }
  }
}

function maskPhone(phone: string): string {
  if (phone.length <= 4) return phone;
  return `${'*'.repeat(phone.length - 4)}${phone.slice(-4)}`;
}
