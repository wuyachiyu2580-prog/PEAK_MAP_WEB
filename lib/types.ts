export type Map = {
  id: string;
  name: string;
  author: string;
  mod_version: string;
  description: string;
  json_file_url: string;
  image_url: string;
  downloads: number;
  likes: number;
  owner_id: string | null;
  created_at: string;
  updated_at: string;
  revision: number;
};

export type MapInsert = Omit<Map, 'id' | 'downloads' | 'created_at' | 'updated_at' | 'revision'>;

export type SortOption = 'newest' | 'downloads';

export type SearchParams = {
  query: string;
  sortBy: SortOption;
};

export type ModVersion = {
  id: string;
  version_name: string;
  created_at: string;
};

export type AccountUser = {
  id: string;
  email: string;
  created_at: string;
};

export type SiteConfig = {
  key: string;
  value: string;
  description: string;
};

export type SiteConfigMap = Record<string, string>;
