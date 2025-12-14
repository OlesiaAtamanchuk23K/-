import { DatabaseService } from './services/DatabaseService';
import { realBooks, realMovies, realMusic } from './real-data';

async function loadRealData() {
  console.log('📦 Загрузка реальных популярных данных...');
  
  const db = new DatabaseService();
  
  try {
    // Создаем пользователя-администратора
    console.log('👤 Создаем администратора...');
    const adminUser = await db.registerUser({
      username: 'admin',
      email: 'admin@example.com',
      password: 'admin123',
      name: 'Администратор Системы'
    });
    
    console.log('✅ Администратор создан: admin / admin123');

    // СОЗДАЕМ ЖАНРЫ 
    console.log('🎭 Создаем жанры...');
    
    const allGenres = new Set<string>();
    
    // Собираем все уникальные жанры из данных
    realBooks.forEach(book => allGenres.add(book.genre));
    realMovies.forEach(movie => allGenres.add(movie.genre));
    realMusic.forEach(music => allGenres.add(music.genre));
    
    const genreMap = new Map<string, string>();
    
    for (const genreName of Array.from(allGenres)) {
      try {
        const genre = await db.createGenre({
          name: genreName,
          description: `Популярные работы в жанре "${genreName}"`
        });
        genreMap.set(genreName, genre.id);
        console.log(`   ✅ Жанр: ${genreName}`);
      } catch (error) {
        // Если жанр уже существует, пропускаем
        console.log(`   ℹ️ Жанр уже существует: ${genreName}`);
      }
    }

    //СОЗДАЕМ АВТОРОВ
    console.log('👥 Создаем авторов, режиссеров и музыкантов...');
    
    const authorMap = new Map<string, string>();
    
    // Авторы книг
    realBooks.forEach(book => {
      if (!authorMap.has(book.author)) {
        authorMap.set(book.author, book.author);
      }
    });
    
    // Режиссеры фильмов
    realMovies.forEach(movie => {
      if (!authorMap.has(movie.director)) {
        authorMap.set(movie.director, movie.director);
      }
    });
    
    // Музыканты
    realMusic.forEach(music => {
      if (!authorMap.has(music.artist)) {
        authorMap.set(music.artist, music.artist);
      }
    });
    
    // Создаем в базе
    const createdAuthors = new Map<string, string>();
    for (const [authorName] of authorMap) {
      try {
        const author = await db.createAuthor({
          name: authorName,
          biography: `Известный ${authorName.includes('режиссёр') ? 'режиссёр' : 'автор'}`
        });
        createdAuthors.set(authorName, author.id);
        console.log(`   ✅ Автор: ${authorName}`);
      } catch (error) {
        console.log(`   ℹ️ Автор уже существует: ${authorName}`);
      }
    }

    // ЗАГРУЖАЕМ КНИГИ 
    console.log(`📚 Загружаем ${realBooks.length} популярных книг...`);
    
    let bookCount = 0;
    for (const book of realBooks) {
      try {
        await db.createMedia({
          title: book.title,
          type: 'BOOK',
          year: book.year,
          rating: Math.floor(Math.random() * 30 + 70) / 10, // 7.0-10.0
          description: `Классика мировой литературы "${book.title}" автора ${book.author}`,
          pages: Math.floor(Math.random() * 500) + 100, // 100-600 страниц
          authorId: createdAuthors.get(book.author),
          genreId: genreMap.get(book.genre),
          addedById: adminUser.id
        });
        
        bookCount++;
        if (bookCount % 10 === 0) {
          console.log(`   📖 Загружено книг: ${bookCount}/${realBooks.length}`);
        }
      } catch (error) {
        console.log(`   ❌ Ошибка при загрузке книги "${book.title}": ${error}`);
      }
    }

    // ЗАГРУЖАЕМ ФИЛЬМЫ 
    console.log(`🎬 Загружаем ${realMovies.length} популярных фильмов...`);
    
    let movieCount = 0;
    for (const movie of realMovies) {
      try {
        await db.createMedia({
          title: movie.title,
          type: 'MOVIE',
          year: movie.year,
          rating: Math.floor(Math.random() * 30 + 70) / 10, 
          description: `Культовый фильм "${movie.title}" режиссёра ${movie.director}`,
          duration: Math.floor(Math.random() * 120) + 60, 
          authorId: createdAuthors.get(movie.director),
          genreId: genreMap.get(movie.genre),
          addedById: adminUser.id
        });
        
        movieCount++;
        if (movieCount % 10 === 0) {
          console.log(`   🎥 Загружено фильмов: ${movieCount}/${realMovies.length}`);
        }
      } catch (error) {
        console.log(`   ❌ Ошибка при загрузке фильма "${movie.title}": ${error}`);
      }
    }

    // ЗАГРУЖАЕМ МУЗЫКУ 
    console.log(`🎵 Загружаем ${realMusic.length} популярных альбомов...`);
    
    let musicCount = 0;
    const formats = ['MP3', 'FLAC', 'WAV', 'AAC', 'OGG'];
    
    for (const music of realMusic) {
      try {
        await db.createMedia({
          title: music.title,
          type: 'MUSIC',
          year: music.year,
          rating: Math.floor(Math.random() * 30 + 70) / 10, 
          description: `Легендарный альбом "${music.title}" исполнителя ${music.artist}`,
          duration: Math.floor(Math.random() * 60) + 30, 
          format: formats[Math.floor(Math.random() * formats.length)],
          authorId: createdAuthors.get(music.artist),
          genreId: genreMap.get(music.genre),
          addedById: adminUser.id
        });
        
        musicCount++;
        if (musicCount % 10 === 0) {
          console.log(`   🎶 Загружено альбомов: ${musicCount}/${realMusic.length}`);
        }
      } catch (error) {
        console.log(`   ❌ Ошибка при загрузке альбома "${music.title}": ${error}`);
      }
    }

    console.log('\n🎉 ЗАГРУЗКА ЗАВЕРШЕНА!');
    console.log('📊 ИТОГИ:');
    console.log(`   📚 Книг: ${bookCount}`);
    console.log(`   🎬 Фильмов: ${movieCount}`);
    console.log(`   🎵 Альбомов: ${musicCount}`);
    console.log(`   👥 Авторов: ${createdAuthors.size}`);
    console.log(`   🎭 Жанров: ${genreMap.size}`);
    console.log('\n🔑 ДАННЫЕ ДЛЯ ВХОДА:');
    console.log('   👤 Логин: admin');
    console.log('   🔐 Пароль: admin123');
    console.log('   📧 Email: admin@example.com');
    console.log('\n🚀 Теперь пользователи могут искать и добавлять популярные медиа в свои коллекции!');

  } catch (error) {
    console.error('❌ Критическая ошибка:', error);
  }
}

loadRealData().catch(console.error);