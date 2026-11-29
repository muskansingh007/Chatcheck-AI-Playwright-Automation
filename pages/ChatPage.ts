import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Page Object for the chatbot UI.
 * Locators are defined once here; tests read like user stories and never touch CSS selectors.
 */
export class ChatPage {
  readonly input: Locator;
  readonly sendButton: Locator;
  readonly clearButton: Locator;
  readonly themeButton: Locator;
  readonly conversation: Locator;
  readonly userMessages: Locator;
  readonly botMessages: Locator;
  readonly typingIndicator: Locator;
  readonly emptyState: Locator;
  readonly error: Locator;

  constructor(readonly page: Page) {
    this.input = page.getByRole('textbox', { name: 'Message' });
    this.sendButton = page.getByRole('button', { name: 'Send' });
    this.clearButton = page.getByRole('button', { name: 'Clear chat' });
    this.themeButton = page.getByRole('button', { name: /dark mode/i });
    this.conversation = page.getByRole('log', { name: 'Conversation' });
    this.userMessages = page.getByTestId('user-message');
    this.botMessages = page.getByTestId('bot-message');
    this.typingIndicator = page.getByTestId('typing-indicator');
    this.emptyState = page.getByTestId('empty-state');
    this.error = page.getByRole('alert');
  }

  /** Opens the chatbot. `timeoutMs` shortens the UI's request timeout for timeout tests. */
  async open(timeoutMs?: number) {
    await this.page.goto(timeoutMs ? `/?timeout=${timeoutMs}` : '/');
    await expect(this.input).toBeVisible();
  }

  async send(message: string) {
    await this.input.fill(message);
    await this.sendButton.click();
  }

  /** Sends a message and returns the bot's reply text (auto-waits for the new bot bubble). */
  async ask(message: string): Promise<string> {
    const before = await this.botMessages.count();
    await this.send(message);
    await expect(this.botMessages).toHaveCount(before + 1);
    return this.replyText(this.botMessages.last());
  }

  async replyText(message: Locator): Promise<string> {
    return (await message.getByTestId('message-text').innerText()).trim();
  }

  /** Clears the conversation, answering the confirm() dialog. */
  async clear(accept = true) {
    this.page.once('dialog', (d) => (accept ? d.accept() : d.dismiss()));
    await this.clearButton.click();
  }
}
