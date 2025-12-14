import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { MediaItem } from '../models/MediaItem';
import { Author } from '../models/Author';
import { Genre } from '../models/Genre';
import { User } from '../models/User';

export class DatabaseService {
  private prisma: PrismaClient;
  private readonly VALID_TYPES = ['BOOK', 'MOVIE', 'MUSIC'];

  constructor() {
    this.prisma = new PrismaClient();
  }

  private validateType(type: string): string {
    const upperType = type.toUpperCase();
    if (!this.VALID_TYPES.includes(upperType)) {
      throw new Error(`Invalid type. Must be one of: ${this.VALID_TYPES.join(', ')}`);
    }
    return upperType;
  }

  // ПОЛЬЗОВАТЕЛИ 
  async registerUser(data: {
    username: string;
    email: string;
    password: string;
    name?: string;
  }): Promise<User> {
    const prisma = this.prisma as any;
    
    const existingUser = await prisma.user.findFirst({
      where: {
        OR: [
          { username: data.username },
          { email: data.email }
        ]
      }
    });

    if (existingUser) {
      throw new Error('Пользователь с таким email или username уже существует');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await prisma.user.create({
      data: {
        username: data.username,
        email: data.email,
        password: hashedPassword,
        name: data.name
      }
    });

    return new User({
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name || undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  }

  async loginUser(email: string, password: string): Promise<User | null> {
    const prisma = this.prisma as any;
    
    const user = await prisma.user.findUnique({
      where: { email }
    });

    if (!user) return null;

    const passwordValid = await bcrypt.compare(password, user.password);
    if (!passwordValid) return null;

    return new User({
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name || undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    });
  }

  async getUserById(id: string): Promise<User | null> {
    const prisma = this.prisma as any;
    
    const user = await prisma.user.findUnique({
      where: { id }
    });

    return user ? new User({
      id: user.id,
      username: user.username,
      email: user.email,
      name: user.name || undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    }) : null;
  }

  // ЛИЧНЫЕ КОЛЛЕКЦИИ 
  async addToUserCollection(userId: string, mediaId: string): Promise<boolean> {
    const prisma = this.prisma as any;
    
    try {
      const existing = await prisma.userCollection.findFirst({
        where: { userId, mediaId }
      });

      if (existing) {
        throw new Error('Медиа уже в вашей коллекции');
      }

      await prisma.userCollection.create({
        data: { userId, mediaId }
      });

      return true;
    } catch (error: any) {
      if (error.message.includes('уже в вашей коллекции')) {
        throw error;
      }
      console.error('Error adding to collection:', error);
      return false;
    }
  }

  async removeFromUserCollection(userId: string, mediaId: string): Promise<boolean> {
    const prisma = this.prisma as any;
    
    try {
      await prisma.userCollection.deleteMany({
        where: { userId, mediaId }
      });
      return true;
    } catch {
      return false;
    }
  }

  async getUserCollection(userId: string): Promise<MediaItem[]> {
    const prisma = this.prisma as any;
    
    try {
      const collections = await prisma.userCollection.findMany({
        where: { userId },
        include: {
          media: {
            include: { 
              author: true, 
              genre: true,
              addedBy: true 
            }
          }
        }
      });

      return collections
        .map((collection: any) => collection.media ? this.mapToMediaItem(collection.media) : null)
        .filter((item: MediaItem | null): item is MediaItem => item !== null);
    } catch (error) {
      console.error('Error getting user collection:', error);
      return [];
    }
  }

  async isInUserCollection(userId: string, mediaId: string): Promise<boolean> {
    const prisma = this.prisma as any;
    
    try {
      const collection = await prisma.userCollection.findFirst({
        where: { userId, mediaId }
      });
      return !!collection;
    } catch {
      return false;
    }
  }

  //МЕДИА 
  async getAllMedia(): Promise<MediaItem[]> {
    const prisma = this.prisma as any;
    
    try {
      const items = await prisma.mediaItem.findMany({
        include: { 
          author: true, 
          genre: true, 
          addedBy: true 
        },
        orderBy: {
          title: 'asc'
        }
      });
      return items.map((item: any) => this.mapToMediaItem(item));
    } catch (error) {
      console.error('Error getting all media:', error);
      return [];
    }
  }

  async getMediaById(id: string): Promise<MediaItem | null> {
    const prisma = this.prisma as any;
    
    try {
      const item = await prisma.mediaItem.findUnique({
        where: { id },
        include: { 
          author: true, 
          genre: true, 
          addedBy: true 
        }
      });
      return item ? this.mapToMediaItem(item) : null;
    } catch (error) {
      console.error('Error getting media by ID:', error);
      return null;
    }
  }

  async createMedia(data: {
    title: string;
    type: string;
    year?: number;
    rating?: number;
    description?: string;
    pages?: number;
    duration?: number;
    format?: string;
    authorId?: string;
    genreId?: string;
    addedById?: string;
  }): Promise<MediaItem> {
    const prisma = this.prisma as any;
    const validatedType = this.validateType(data.type);

    try {
      const itemData: any = {
        title: data.title,
        type: validatedType,
      };

      if (data.year !== undefined) itemData.year = data.year;
      if (data.rating !== undefined) itemData.rating = data.rating;
      if (data.description !== undefined) itemData.description = data.description;
      if (data.pages !== undefined) itemData.pages = data.pages;
      if (data.duration !== undefined) itemData.duration = data.duration;
      if (data.format !== undefined) itemData.format = data.format;
      if (data.authorId !== undefined) itemData.authorId = data.authorId;
      if (data.genreId !== undefined) itemData.genreId = data.genreId;
      if (data.addedById !== undefined) itemData.addedById = data.addedById;

      const item = await prisma.mediaItem.create({
        data: itemData,
        include: { 
          author: true, 
          genre: true, 
          addedBy: true 
        }
      });

      return this.mapToMediaItem(item);
    } catch (error) {
      console.error('Error creating media:', error);
      throw error;
    }
  }

  async deleteMedia(id: string): Promise<boolean> {
    const prisma = this.prisma as any;
    
    try {
      await prisma.mediaItem.delete({ where: { id } });
      return true;
    } catch {
      return false;
    }
  }

  async searchMedia(query: string): Promise<MediaItem[]> {
    const prisma = this.prisma as any;
    
    try {
      const items = await prisma.mediaItem.findMany({
        include: { 
          author: true, 
          genre: true, 
          addedBy: true 
        }
      });
      
      // Фильтруем на стороне приложения
      const lowerQuery = query.toLowerCase();
      const filteredItems = items.filter((item: any) => {
        const titleMatch = item.title?.toLowerCase().includes(lowerQuery);
        const descMatch = item.description?.toLowerCase().includes(lowerQuery);
        return titleMatch || descMatch;
      });
      
      return filteredItems.map((item: any) => this.mapToMediaItem(item));
    } catch (error) {
      console.error('Error searching media:', error);
      return [];
    }
  }

  async getMediaByType(type: string): Promise<MediaItem[]> {
    const prisma = this.prisma as any;
    const validatedType = this.validateType(type);
    
    try {
      const items = await prisma.mediaItem.findMany({
        where: { type: validatedType },
        include: { 
          author: true, 
          genre: true, 
          addedBy: true 
        }
      });
      return items.map((item: any) => this.mapToMediaItem(item));
    } catch (error) {
      console.error('Error getting media by type:', error);
      return [];
    }
  }

  // АВТОРЫ
  async getAllAuthors(): Promise<Author[]> {
    const prisma = this.prisma as any;
    
    try {
      const authors = await prisma.author.findMany();
      return authors.map((author: any) => this.mapToAuthor(author));
    } catch (error) {
      console.error('Error getting authors:', error);
      return [];
    }
  }

  async createAuthor(data: {
    name: string;
    biography?: string;
    birthYear?: number;
    nationality?: string;
  }): Promise<Author> {
    const prisma = this.prisma as any;
    
    try {
      const authorData: any = { name: data.name };
      if (data.biography !== undefined) authorData.biography = data.biography;
      if (data.birthYear !== undefined) authorData.birthYear = data.birthYear;
      if (data.nationality !== undefined) authorData.nationality = data.nationality;

      const author = await prisma.author.create({ data: authorData });
      return this.mapToAuthor(author);
    } catch (error) {
      console.error('Error creating author:', error);
      throw error;
    }
  }

  // ЖАНРЫ
  async getAllGenres(): Promise<Genre[]> {
    const prisma = this.prisma as any;
    
    try {
      const genres = await prisma.genre.findMany();
      return genres.map((genre: any) => this.mapToGenre(genre));
    } catch (error) {
      console.error('Error getting genres:', error);
      return [];
    }
  }

  async createGenre(data: { name: string; description?: string }): Promise<Genre> {
    const prisma = this.prisma as any;
    
    try {
      const genreData: any = { name: data.name };
      if (data.description !== undefined) genreData.description = data.description;

      const genre = await prisma.genre.create({ data: genreData });
      return this.mapToGenre(genre);
    } catch (error) {
      console.error('Error creating genre:', error);
      throw error;
    }
  }

  //СТАТИСТИКА 
  async getStatistics() {
    const prisma = this.prisma as any;
    
    try {
      const totalMedia = await prisma.mediaItem.count();
      const totalAuthors = await prisma.author.count();
      const totalGenres = await prisma.genre.count();
      const totalUsers = await prisma.user.count();

      const books = await prisma.mediaItem.count({ where: { type: 'BOOK' } });
      const movies = await prisma.mediaItem.count({ where: { type: 'MOVIE' } });
      const music = await prisma.mediaItem.count({ where: { type: 'MUSIC' } });

      const avgRating = await prisma.mediaItem.aggregate({
        _avg: { rating: true }
      });

      return {
        totalMedia,
        totalAuthors,
        totalGenres,
        totalUsers,
        byType: { books, movies, music },
        avgRating: avgRating._avg.rating || 0
      };
    } catch (error) {
      console.error('Error getting statistics:', error);
      return null;
    }
  }

  // МАППИНГ 
  private mapToMediaItem(item: any): MediaItem {
    return new MediaItem({
      id: item.id,
      title: item.title,
      type: item.type,
      year: item.year || undefined,
      rating: item.rating || undefined,
      description: item.description || undefined,
      pages: item.pages || undefined,
      duration: item.duration || undefined,
      format: item.format || undefined,
      author: item.author ? this.mapToAuthor(item.author) : undefined,
      genre: item.genre ? this.mapToGenre(item.genre) : undefined,
      authorId: item.authorId || undefined,
      genreId: item.genreId || undefined,
      addedById: item.addedById || undefined,
      addedBy: item.addedBy ? new User({
        id: item.addedBy.id,
        username: item.addedBy.username,
        email: item.addedBy.email,
        name: item.addedBy.name || undefined
      }) : undefined,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt
    });
  }

  private mapToAuthor(author: any): Author {
    return new Author({
      id: author.id,
      name: author.name,
      biography: author.biography || undefined,
      birthYear: author.birthYear || undefined,
      nationality: author.nationality || undefined,
      createdAt: author.createdAt,
      updatedAt: author.updatedAt
    });
  }

  private mapToGenre(genre: any): Genre {
    return new Genre({
      id: genre.id,
      name: genre.name,
      description: genre.description || undefined,
      createdAt: genre.createdAt,
      updatedAt: genre.updatedAt
    });
  }
}