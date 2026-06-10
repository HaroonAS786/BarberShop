export interface EmailProvider {
  sendEmail(to: string, subject: string, body: string): Promise<void>;
}

export interface SmsProvider {
  sendSms(to: string, body: string): Promise<void>;
}

export class ConsoleEmailProvider implements EmailProvider {
  async sendEmail(to: string, subject: string, body: string) {
    console.info("[email]", { to, subject, body });
  }
}

export class ConsoleSmsProvider implements SmsProvider {
  async sendSms(to: string, body: string) {
    console.info("[sms]", { to, body });
  }
}
