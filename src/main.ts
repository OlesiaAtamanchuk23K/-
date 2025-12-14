import { CLI } from './cli/CLI';
import { DatabaseService } from './services/DatabaseService';
import { MediaItem } from './models/MediaItem';
import { Author } from './models/Author';
import { Genre } from './models/Genre';
import { User } from './models/User';

class MediaOrganizer {
  private cli: CLI;
  private db: DatabaseService;
  private currentUser: User | null = null;

  constructor() {
    this.cli = new CLI();
    this.db = new DatabaseService();
  }

  async start(): Promise<void> {
    try {
      this.cli.clearScreen();
      this.cli.success('🎬 Медиа Органайзер с Коллекциями!');
      await this.authMenu();
    } catch (error) {
      this.cli.error(`Ошибка: ${error}`);
    } finally {
      this.cli.close();
    }
  }

  // ============= АВТОРИЗАЦИЯ =============
  private async authMenu(): Promise<void> {
    let running = true;

    while (running) {
      this.cli.clearScreen();
      
      if (this.currentUser) {
        this.cli.print(`👋 Привет, ${this.currentUser.name || this.currentUser.username}!`);
        this.cli.print('');
      }

      this.cli.printMenu(this.currentUser ? 'Главное меню' : 'Авторизация', {
        '1': this.currentUser ? '📚 Общая коллекция' : '📝 Регистрация',
        '2': this.currentUser ? '⭐ Моя коллекция' : '🔑 Вход',
        '3': this.currentUser ? '➕ Добавить медиа' : '🚪 Выйти',
        '4': this.currentUser ? '🔍 Поиск медиа' : '',
        '5': this.currentUser ? '📂 По типу' : '',
        '6': this.currentUser ? '📊 Статистика' : '',
        '7': this.currentUser ? '🚪 Выйти' : '',
        '0': this.currentUser ? '❌ Выход из приложения' : '❌ Выход'
      });

      const choice = await this.cli.ask('Выберите действие: ');

      if (this.currentUser) {
        switch (choice) {
          case '1': await this.viewAllMedia(); break;
          case '2': await this.viewMyCollection(); break;
          case '3': await this.addMedia(); break;
          case '4': await this.searchMedia(); break;
          case '5': await this.viewByType(); break;
          case '6': await this.showStats(); break;
          case '7': 
            this.currentUser = null;
            this.cli.success('Вы вышли из аккаунта');
            await this.waitForEnter();
            break;
          case '0': 
            running = false;
            this.cli.success('До свидания!');
            break;
          default: 
            this.cli.error('Неверный выбор');
            await this.waitForEnter();
        }
      } else {
        switch (choice) {
          case '1': await this.register(); break;
          case '2': await this.login(); break;
          case '0': 
            running = false;
            this.cli.success('До свидания!');
            break;
          default: 
            this.cli.error('Неверный выбор');
            await this.waitForEnter();
        }
      }
    }
  }

  private async register(): Promise<void> {
    this.cli.clearScreen();
    this.cli.print('📝 Регистрация нового пользователя\n');

    try {
      const username = await this.cli.ask('Имя пользователя: ');
      const email = await this.cli.ask('Email: ');
      const password = await this.cli.ask('Пароль: ');
      const name = await this.cli.ask('Полное имя (опционально): ');

      if (!username.trim() || !email.trim() || !password.trim()) {
        this.cli.error('Все поля обязательны');
        await this.waitForEnter();
        return;
      }

      const user = await this.db.registerUser({
        username: username.trim(),
        email: email.trim(),
        password: password.trim(),
        name: name.trim() || undefined
      });

      this.currentUser = user;
      this.cli.success(`✅ Регистрация успешна! Добро пожаловать, ${user.name || user.username}!`);
      await this.waitForEnter();

    } catch (error: any) {
      this.cli.error(`❌ Ошибка регистрации: ${error.message || error}`);
      await this.waitForEnter();
    }
  }

  private async login(): Promise<void> {
    this.cli.clearScreen();
    this.cli.print('🔑 Вход в систему\n');

    try {
      const email = await this.cli.ask('Email: ');
      const password = await this.cli.ask('Пароль: ');

      const user = await this.db.loginUser(email.trim(), password.trim());

      if (user) {
        this.currentUser = user;
        this.cli.success(`✅ Вход успешен! Добро пожаловать, ${user.name || user.username}!`);
      } else {
        this.cli.error('❌ Неверный email или пароль');
      }

      await this.waitForEnter();

    } catch (error: any) {
      this.cli.error(`❌ Ошибка входа: ${error.message || error}`);
      await this.waitForEnter();
    }
  }

  // ============= ОСНОВНЫЕ ФУНКЦИИ =============
  private async viewAllMedia(): Promise<void> {
    this.cli.clearScreen();
    this.cli.print('📚 Вся медиа-коллекция:\n');

    try {
      const items = await this.db.getAllMedia();
      if (items.length === 0) {
        this.cli.print('📭 Коллекция пуста');
      } else {
        this.cli.table(items);
        
        this.cli.print('\n---');
        const choice = await this.cli.ask('Введите номер для деталей (или Enter для возврата): ');
        if (choice && !isNaN(parseInt(choice)) && items[parseInt(choice) - 1]) {
          await this.showMediaDetails(items[parseInt(choice) - 1]);
        }
      }
    } catch (error) {
      this.cli.error('Ошибка при загрузке медиа');
    }

    await this.waitForEnter();
  }

  private async viewMyCollection(): Promise<void> {
    if (!this.currentUser) {
      this.cli.error('Сначала войдите в систему');
      await this.waitForEnter();
      return;
    }

    this.cli.clearScreen();
    this.cli.print(`⭐ Моя коллекция (${this.currentUser.username}):\n`);

    try {
      const items = await this.db.getUserCollection(this.currentUser.id);
      if (items.length === 0) {
        this.cli.print('📭 Ваша коллекция пуста. Добавьте медиа из общей коллекции!');
      } else {
        this.cli.table(items);
        
        this.cli.print('\n---');
        const choice = await this.cli.ask('Введите номер для деталей (или Enter для возврата): ');
        if (choice && !isNaN(parseInt(choice)) && items[parseInt(choice) - 1]) {
          await this.showMediaDetails(items[parseInt(choice) - 1], true);
        }
      }
    } catch (error) {
      this.cli.error('Ошибка при загрузке вашей коллекции');
    }

    await this.waitForEnter();
  }

  private async addMedia(): Promise<void> {
    if (!this.currentUser) {
      this.cli.error('Сначала войдите в систему');
      await this.waitForEnter();
      return;
    }

    this.cli.clearScreen();
    this.cli.print('➕ Добавление нового медиа в общую коллекцию\n');

    try {
      // Выбор типа
      this.cli.print('Тип медиа:');
      this.cli.print('1. 📚 Книга');
      this.cli.print('2. 🎬 Фильм');
      this.cli.print('3. 🎵 Музыка');
      
      const typeChoice = await this.cli.ask('Выберите тип (1-3): ');
      let type: string;
      
      switch (typeChoice) {
        case '1': type = 'BOOK'; break;
        case '2': type = 'MOVIE'; break;
        case '3': type = 'MUSIC'; break;
        default:
          this.cli.error('Неверный выбор типа');
          await this.waitForEnter();
          return;
      }

      const title = await this.cli.ask('Название: ');
      if (!title.trim()) {
        this.cli.error('Название не может быть пустым');
        await this.waitForEnter();
        return;
      }

      const yearStr = await this.cli.ask('Год (опционально): ');
      const ratingStr = await this.cli.ask('Рейтинг 0-10 (опционально): ');
      const description = await this.cli.ask('Описание (опционально): ');

      const year = yearStr ? parseInt(yearStr) : undefined;
      let rating = ratingStr ? parseFloat(ratingStr) : undefined;
      
      if (rating !== undefined && (rating < 0 || rating > 10)) {
        this.cli.error('Рейтинг должен быть от 0 до 10');
        rating = undefined;
      }

      let pages: number | undefined;
      let duration: number | undefined;
      let format: string | undefined;

      if (type === 'BOOK') {
        const pagesStr = await this.cli.ask('Количество страниц (опционально): ');
        pages = pagesStr ? parseInt(pagesStr) : undefined;
      } else {
        const durationStr = await this.cli.ask('Продолжительность в минуты (опционально): ');
        duration = durationStr ? parseInt(durationStr) : undefined;
        if (type === 'MUSIC') {
          format = await this.cli.ask('Формат (опционально): ');
        }
      }

      // Авторы
      const authors = await this.db.getAllAuthors();
      let authorId: string | undefined;

      if (authors.length > 0) {
        this.cli.print('\n📋 Существующие авторы:');
        authors.forEach((author: Author, i: number) => this.cli.print(`${i + 1}. ${author.toString()}`));
        this.cli.print(`${authors.length + 1}. ➕ Добавить нового автора`);
        this.cli.print(`${authors.length + 2}. ✏️ Пропустить`);
        
        const authorChoice = await this.cli.ask('\nВыберите вариант: ');
        const choiceNum = parseInt(authorChoice);
        
        if (!isNaN(choiceNum)) {
          if (choiceNum >= 1 && choiceNum <= authors.length) {
            authorId = authors[choiceNum - 1].id;
          } else if (choiceNum === authors.length + 1) {
            const newAuthorName = await this.cli.ask('Имя нового автора: ');
            if (newAuthorName.trim()) {
              const newAuthor = await this.db.createAuthor({ name: newAuthorName.trim() });
              authorId = newAuthor.id;
            }
          }
        }
      }

      // Жанры
      const genres = await this.db.getAllGenres();
      let genreId: string | undefined;

      if (genres.length > 0) {
        this.cli.print('\n🎭 Существующие жанры:');
        genres.forEach((genre: Genre, i: number) => this.cli.print(`${i + 1}. ${genre.toString()}`));
        this.cli.print(`${genres.length + 1}. ➕ Добавить новый жанр`);
        this.cli.print(`${genres.length + 2}. ✏️ Пропустить`);
        
        const genreChoice = await this.cli.ask('\nВыберите вариант: ');
        const choiceNum = parseInt(genreChoice);
        
        if (!isNaN(choiceNum)) {
          if (choiceNum >= 1 && choiceNum <= genres.length) {
            genreId = genres[choiceNum - 1].id;
          } else if (choiceNum === genres.length + 1) {
            const newGenreName = await this.cli.ask('Название нового жанра: ');
            if (newGenreName.trim()) {
              const newGenre = await this.db.createGenre({ name: newGenreName.trim() });
              genreId = newGenre.id;
            }
          }
        }
      }

      // Создание медиа
      const media = await this.db.createMedia({
        title: title.trim(),
        type,
        year,
        rating,
        description: description?.trim() || undefined,
        pages,
        duration,
        format,
        authorId,
        genreId,
        addedById: this.currentUser.id
      });

      this.cli.success(`✅ Медиа "${media.title}" добавлено в общую коллекцию!`);
      
      // Предложить добавить в свою коллекцию
      const addToMy = await this.cli.ask('Добавить в вашу коллекцию? (Y/n): ');
      if (addToMy.toLowerCase() !== 'n') {
        try {
          await this.db.addToUserCollection(this.currentUser.id, media.id);
          this.cli.success('✅ Также добавлено в вашу коллекцию!');
        } catch (error: any) {
          if (error.message.includes('уже в вашей коллекции')) {
            this.cli.info('Медиа уже в вашей коллекции');
          }
        }
      }

    } catch (error: any) {
      this.cli.error(`❌ Ошибка: ${error.message || error}`);
    }

    await this.waitForEnter();
  }

  private async searchMedia(): Promise<void> {
    this.cli.clearScreen();
    this.cli.print('🔍 Поиск медиа\n');

    const query = await this.cli.ask('Введите поисковый запрос: ');
    
    if (!query.trim()) {
      this.cli.error('Запрос не может быть пустым');
      await this.waitForEnter();
      return;
    }

    try {
      const results = await this.db.searchMedia(query.trim());
      if (results.length === 0) {
        this.cli.print(`\n📭 По запросу "${query}" ничего не найдено`);
      } else {
        this.cli.print(`\n✅ Найдено ${results.length} результатов:`);
        this.cli.table(results);
        
        if (this.currentUser) {
          this.cli.print('\n---');
          const choice = await this.cli.ask('Введите номер чтобы добавить в вашу коллекцию (или Enter для возврата): ');
          if (choice && !isNaN(parseInt(choice)) && results[parseInt(choice) - 1]) {
            const item = results[parseInt(choice) - 1];
            await this.addToMyCollection(item);
          }
        }
      }
    } catch (error) {
      this.cli.error('Ошибка при поиске');
    }

    await this.waitForEnter();
  }

  private async addToMyCollection(item: MediaItem): Promise<void> {
    if (!this.currentUser) return;

    try {
      await this.db.addToUserCollection(this.currentUser.id, item.id);
      this.cli.success(`✅ "${item.title}" добавлено в вашу коллекцию!`);
    } catch (error: any) {
      if (error.message.includes('уже в вашей коллекции')) {
        this.cli.info('Это медиа уже в вашей коллекции');
      } else {
        this.cli.error(`❌ Ошибка: ${error.message}`);
      }
    }
    await this.waitForEnter();
  }

  private async viewByType(): Promise<void> {
    this.cli.clearScreen();
    this.cli.printMenu('Просмотр по типу', {
      '1': '📚 Книги',
      '2': '🎬 Фильмы',
      '3': '🎵 Музыка',
      '4': '🔙 Назад'
    });

    const choice = await this.cli.ask('Выберите тип: ');
    
    let type: string;
    switch (choice) {
      case '1': type = 'BOOK'; break;
      case '2': type = 'MOVIE'; break;
      case '3': type = 'MUSIC'; break;
      case '4': return;
      default:
        this.cli.error('Неверный выбор');
        await this.waitForEnter();
        return;
    }

    try {
      const items = await this.db.getMediaByType(type);
      if (items.length === 0) {
        this.cli.print(`\n📭 ${this.getTypeEmoji(type)} ${this.getTypeName(type)}: коллекция пуста`);
      } else {
        this.cli.print(`\n${this.getTypeEmoji(type)} ${this.getTypeName(type)} (${items.length}):`);
        this.cli.table(items);
        
        if (this.currentUser) {
          this.cli.print('\n---');
          const addChoice = await this.cli.ask('Введите номер чтобы добавить в коллекцию (или Enter для возврата): ');
          if (addChoice && !isNaN(parseInt(addChoice)) && items[parseInt(addChoice) - 1]) {
            await this.addToMyCollection(items[parseInt(addChoice) - 1]);
          }
        }
      }
    } catch (error: any) {
      this.cli.error(`❌ Ошибка: ${error.message || error}`);
    }

    await this.waitForEnter();
  }

  private async showMediaDetails(item: MediaItem, fromMyCollection: boolean = false): Promise<void> {
    this.cli.clearScreen();
    this.cli.print(item.getDetails());
    
    if (item.addedBy) {
      this.cli.print(`👤 Добавил: ${item.addedBy.name || item.addedBy.username}`);
    }
    
    if (this.currentUser) {
      const inMyCollection = await this.db.isInUserCollection(this.currentUser.id, item.id);
      this.cli.print(`⭐ В моей коллекции: ${inMyCollection ? '✅ Да' : '❌ Нет'}`);
    }
    
    this.cli.print('\n--- Действия ---');
    
    const options: { [key: string]: string } = {};
    
    if (this.currentUser) {
      const inMyCollection = await this.db.isInUserCollection(this.currentUser.id, item.id);
      if (inMyCollection) {
        options['1'] = '🗑️ Удалить из моей коллекции';
      } else {
        options['1'] = '⭐ Добавить в мою коллекцию';
      }
    }
    
    if (fromMyCollection) {
      options['2'] = '🗑️ Удалить из моей коллекции';
    }
    
    options['3'] = '🔙 Назад';
    
    this.cli.printMenu('Выберите действие', options);

    const choice = await this.cli.ask('Выберите: ');
    
    if (this.currentUser) {
      if (choice === '1') {
        const inMyCollection = await this.db.isInUserCollection(this.currentUser.id, item.id);
        if (inMyCollection) {
          const confirm = await this.cli.ask(`Удалить "${item.title}" из вашей коллекции? (y/N): `);
          if (confirm.toLowerCase() === 'y') {
            const success = await this.db.removeFromUserCollection(this.currentUser.id, item.id);
            if (success) {
              this.cli.success('✅ Удалено из вашей коллекции!');
              await this.waitForEnter();
              return;
            }
          }
        } else {
          await this.addToMyCollection(item);
        }
      }
    }
    
    if (choice === '2' && fromMyCollection) {
      const confirm = await this.cli.ask(`Удалить "${item.title}" из вашей коллекции? (y/N): `);
      if (confirm.toLowerCase() === 'y') {
        const success = await this.db.removeFromUserCollection(this.currentUser!.id, item.id);
        if (success) {
          this.cli.success('✅ Удалено из вашей коллекции!');
          await this.waitForEnter();
        }
      }
    }
  }

  private async showStats(): Promise<void> {
    this.cli.clearScreen();
    this.cli.print('📊 Статистика\n');

    try {
      const stats = await this.db.getStatistics();
      
      if (stats) {
        this.cli.print(`📚 Всего медиа: ${stats.totalMedia}`);
        this.cli.print(`   📖 Книги: ${stats.byType.books}`);
        this.cli.print(`   🎬 Фильмы: ${stats.byType.movies}`);
        this.cli.print(`   🎵 Музыка: ${stats.byType.music}`);
        this.cli.print(`👤 Пользователей: ${stats.totalUsers}`);
        this.cli.print(`✍️ Авторов: ${stats.totalAuthors}`);
        this.cli.print(`🎭 Жанров: ${stats.totalGenres}`);
        
        if (stats.totalMedia > 0) {
          this.cli.print(`⭐ Средний рейтинг: ${stats.avgRating.toFixed(1)}/10`);
        }
        
        if (this.currentUser) {
          const myCollection = await this.db.getUserCollection(this.currentUser.id);
          this.cli.print(`\n⭐ Ваша коллекция: ${myCollection.length} медиа`);
        }
      }
    } catch (error) {
      this.cli.error('Ошибка при загрузке статистики');
    }

    await this.waitForEnter();
  }

  private getTypeEmoji(type: string): string {
    switch (type) {
      case 'BOOK': return '📚';
      case 'MOVIE': return '🎬';
      case 'MUSIC': return '🎵';
      default: return '📁';
    }
  }

  private getTypeName(type: string): string {
    switch (type) {
      case 'BOOK': return 'Книги';
      case 'MOVIE': return 'Фильмы';
      case 'MUSIC': return 'Музыка';
      default: return 'Медиа';
    }
  }

  private async waitForEnter(): Promise<void> {
    await this.cli.ask('\nНажмите Enter для продолжения...');
  }
}

// Запуск приложения
const app = new MediaOrganizer();
app.start().catch(console.error);