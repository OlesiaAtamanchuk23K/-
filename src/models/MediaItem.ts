import { BaseModel } from './BaseModel';
import { Author } from './Author';
import { Genre } from './Genre';
import { User } from './User';

export class MediaItem extends BaseModel {
  title: string;
  type: string;
  year?: number;
  rating?: number;
  description?: string;
  pages?: number;
  duration?: number;
  format?: string;
  author?: Author;
  genre?: Genre;
  authorId?: string;
  genreId?: string;
  addedById?: string;       
  addedBy?: User;           

  constructor(data: Partial<MediaItem>) {
    super(data);
    this.title = data.title || '';
    this.type = data.type || 'BOOK';
    this.year = data.year;
    this.rating = data.rating || 0;
    this.description = data.description;
    this.pages = data.pages;
    this.duration = data.duration;
    this.format = data.format;
    this.author = data.author;
    this.genre = data.genre;
    this.authorId = data.authorId;
    this.genreId = data.genreId;
    this.addedById = data.addedById;     
    this.addedBy = data.addedBy;         
  }

  toString(): string {
    const year = this.year ? this.year.toString() : 'N/A';
    const rating = this.rating ? this.rating.toFixed(1) : 'N/A';
    return `${this.type}: ${this.title} (${year}) - ${rating}/10`;
  }

  getDetails(): string {
    const typeEmoji = this.type === 'BOOK' ? '📚' : 
                     this.type === 'MOVIE' ? '🎬' : '🎵';
    
    let details = `${typeEmoji} ${this.title}\n`;
    details += `📌 Type: ${this.type}\n`;
    details += `📅 Year: ${this.year || 'N/A'}\n`;
    details += `⭐ Rating: ${this.rating?.toFixed(1) || 'N/A'}/10\n`;
    details += `📝 Description: ${this.description || 'N/A'}\n`;
    details += `👤 Author: ${this.author?.name || 'N/A'}\n`;
    details += `🎭 Genre: ${this.genre?.name || 'N/A'}\n`;
    
    if (this.addedBy) {
      details += `➕ Added by: ${this.addedBy.name || this.addedBy.username}\n`;
    }
    
    if (this.type === 'BOOK' && this.pages) {
      details += `📄 Pages: ${this.pages}\n`;
    } else if (this.duration) {
      details += `⏱️ Duration: ${this.duration} minutes\n`;
    }
    
    if (this.type === 'MUSIC' && this.format) {
      details += `🎵 Format: ${this.format}\n`;
    }
    
    return details;
  }
}