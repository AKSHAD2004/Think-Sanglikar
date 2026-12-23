export type Category =
  | 'सांगलीचा इतिहास'
  | 'सांगलीतील पर्यटन स्थळे'
  | 'व्यक्तीविशेष'
  | 'सांगलीतील बातम्या'
  | 'इतर';

export type CategoryFilter = 'all' | Category;

export interface Article {
  id: string;
  title: string;
  excerpt: string;
  category: Category;
  author: string;
  date: string;
  readTimeMinutes: number;
  imageUrl: string;
  imageAlt: string;
  keywords: string[];
  body: string[];
  highlights?: string[];
  location?: string;
  isPopular?: boolean;
  isTrending?: boolean;
  feedPage?: number;
}

export type ActiveModal = 'contact' | 'privacy' | 'bookmarks' | null;
