// lib/types.ts - LEAN: Clean types without deprecated methods

export interface ImageAnalysis {
  productType: string;
  dominantColors: string[];
  style: string;
  mood: string;
  suggestedScenarios: {
    id: string;
    name: string;
    description: string;
    prompt: string;
  }[];
  description?: string;
  tags?: string[];
  confidence?: number;
  rawSuggestions?: string[];
}

export interface TransitionSuggestion {
  id: string;
  name: string;
  description: string;
  prompt: string;
  style?: string;
  duration: number;
  difficulty?: 'easy' | 'medium' | 'hard';
  complexity?: 'simple' | 'medium' | 'hard';
  tags?: string[];
  estimatedTime?: number;
}

export interface VideoStatus {
  status: 'processing' | 'completed' | 'failed';
  progress: number;
  videoUrl?: string;
  error?: string;
  estimatedTimeRemaining?: number;
}

export interface AudioSuggestion {
  id: string;
  name: string;
  description: string;
  genre: string;
  mood: string;
  duration: number;
  url: string;
  tags: string[];
}

export interface ViralTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  duration: number;
  estimatedViralScore: number;
  prompt: string;
  tags: string[];
  example?: string;
  requiredImages?: {
    imageA: string;
  };
  superOptimizedPrompt?: string;
  trending?: boolean;
}