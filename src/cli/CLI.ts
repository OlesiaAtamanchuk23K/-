import readline from 'readline';

export class CLI {
  private rl: readline.Interface;

  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });
  }

  ask(question: string): Promise<string> {
    return new Promise((resolve) => {
      this.rl.question(question, resolve);
    });
  }

  print(message: string): void {
    console.log(message);
  }

  error(message: string): void {
    console.error(`❌ ${message}`);
  }

  success(message: string): void {
    console.log(`✅ ${message}`);
  }

  info(message: string): void {
    console.log(`ℹ️ ${message}`);
  }

  table(data: any[]): void {
    if (data.length === 0) {
      this.print('📭 Нет данных');
      return;
    }
    
    // Простой вывод таблицы
    data.forEach((item, index) => {
      this.print(`${index + 1}. ${item.toString()}`);
    });
  }

  clearScreen(): void {
    console.clear();
  }

  printMenu(title: string, options: { [key: string]: string }): void {
    this.print(`\n=== ${title} ===\n`);
    Object.entries(options).forEach(([key, value]) => {
      this.print(`${key}. ${value}`);
    });
    this.print('');
  }

  close(): void {
    this.rl.close();
  }
}