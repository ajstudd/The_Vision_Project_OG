import { extract } from '@extractus/article-extractor';
import axios from 'axios';
import { SynapseMetadata } from '../types';

export class MetadataService {
  /**
   * Extract metadata from URL
   */
  async extractFromUrl(url: string): Promise<Partial<SynapseMetadata> & { title?: string; content?: string }> {
    try {
      // Try to extract article content
      const article = await extract(url);
      
      if (article) {
        return {
          title: article.title || undefined,
          content: article.content || undefined,
          description: article.description || undefined,
          author: article.author || undefined,
          imageUrl: article.image || undefined,
        };
      }

      // Fallback: fetch HTML and extract basic metadata
      const response = await axios.get(url, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        },
        timeout: 10000,
      });

      const html = response.data;
      
      return {
        title: this.extractMetaTag(html, 'og:title') || this.extractTitle(html),
        description: this.extractMetaTag(html, 'og:description') || this.extractMetaTag(html, 'description'),
        imageUrl: this.extractMetaTag(html, 'og:image'),
        author: this.extractMetaTag(html, 'author'),
      };
    } catch (error: any) {
      console.error('Metadata extraction error:', error.message);
      return {};
    }
  }

  /**
   * Extract YouTube or Vimeo video ID
   */
  extractVideoId(url: string): { platform: 'youtube' | 'vimeo' | null; videoId: string | null } {
    // YouTube
    const youtubeRegex = /(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=)|youtu\.be\/)([^"&?\/\s]{11})/;
    const youtubeMatch = url.match(youtubeRegex);
    if (youtubeMatch) {
      return { platform: 'youtube', videoId: youtubeMatch[1] };
    }

    // Vimeo
    const vimeoRegex = /vimeo\.com\/(?:channels\/(?:\w+\/)?|groups\/(?:[^\/]*)\/videos\/|video\/|)(\d+)/;
    const vimeoMatch = url.match(vimeoRegex);
    if (vimeoMatch) {
      return { platform: 'vimeo', videoId: vimeoMatch[1] };
    }

    return { platform: null, videoId: null };
  }

  /**
   * Detect content type from URL
   */
  detectTypeFromUrl(url: string): string | null {
    if (url.includes('youtube.com') || url.includes('youtu.be') || url.includes('vimeo.com')) {
      return 'video';
    }

    if (url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i)) {
      return 'image';
    }

    if (url.includes('amazon.com') || url.includes('ebay.com') || url.includes('shop')) {
      return 'product';
    }

    return null;
  }

  /**
   * Extract meta tag content from HTML
   */
  private extractMetaTag(html: string, property: string): string | undefined {
    const regex = new RegExp(
      `<meta\\s+(?:property|name)=["']${property}["']\\s+content=["']([^"']+)["']`,
      'i'
    );
    const match = html.match(regex);
    return match ? match[1] : undefined;
  }

  /**
   * Extract title from HTML
   */
  private extractTitle(html: string): string | undefined {
    const match = html.match(/<title>([^<]+)<\/title>/i);
    return match ? match[1].trim() : undefined;
  }

  /**
   * Extract favicon URL
   */
  extractFavicon(url: string): string {
    try {
      const urlObj = new URL(url);
      return `${urlObj.protocol}//${urlObj.hostname}/favicon.ico`;
    } catch {
      return '';
    }
  }
}

export const metadataService = new MetadataService();
