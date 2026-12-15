export interface WorkImage {
  url: string;
  publicId?: string;
  width?: number;
  height?: number;
  alt?: string;
}

export interface WorkItem {
  _id: string;
  title: string;
  slug: string;
  category: string;
  year: string;
  shortDescription: string;
  description: string;
  image: WorkImage;
  tone: string;
  stack: string[];
  liveUrl: string;
  repoUrl: string;
  featured: boolean;
  published: boolean;
  order: number;
  createdAt?: string;
  updatedAt?: string;
}
