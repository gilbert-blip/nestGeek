/**
 * @fileoverview Example: Encrypting Article Content
 * @module encryption/examples
 * @description Demonstrates envelope encryption for article content in your existing system
 */

import { Injectable } from '@nestjs/common';
import { EncryptionService, EncryptedPayload } from '../encryption.service';

/**
 * Encrypted Article Service Example
 * @class EncryptedArticleService
 * @description Integrates envelope encryption with your existing articles module
 */
@Injectable()
export class EncryptedArticleService {
    constructor(private readonly encryptionService: EncryptionService) { }

    /**
     * Encrypts article content before storage
     * @param {string} articleId - Article identifier
     * @param {string} content - Article content to encrypt
     * @param {string} authorId - Author user ID
     * @returns {Promise<EncryptedPayload>} Encrypted content
     * 
     * @example
     * // In your ArticlesService
     * const encryptedContent = await encryptedArticleService.encryptArticleContent(
     *   article.id,
     *   article.content,
     *   article.authorId
     * );
     * 
     * // Store in database
     * await prisma.article.update({
     *   where: { id: article.id },
     *   data: {
     *     encryptedContent: JSON.stringify(encryptedContent),
     *     contentKeyId: encryptedContent.keyId
     *   }
     * });
     */
    async encryptArticleContent(
        articleId: string,
        content: string,
        authorId: string,
    ): Promise<EncryptedPayload> {
        const plaintext = Buffer.from(content, 'utf8');

        return this.encryptionService.encrypt(plaintext, {
            articleId,
            authorId,
            dataType: 'article-content',
            environment: process.env.NODE_ENV || 'development',
        });
    }

    /**
     * Decrypts article content for display
     * @param {EncryptedPayload} encryptedContent - Encrypted content from database
     * @returns {Promise<string>} Decrypted article content
     * 
     * @example
     * // In your ArticlesController
     * const article = await prisma.article.findUnique({ where: { id } });
     * const encryptedContent = JSON.parse(article.encryptedContent);
     * const content = await encryptedArticleService.decryptArticleContent(encryptedContent);
     * 
     * return {
     *   data: {
     *     type: 'articles',
     *     id: article.id,
     *     attributes: {
     *       title: article.title,
     *       content: content, // Decrypted content
     *       published: article.published
     *     }
     *   }
     * };
     */
    async decryptArticleContent(encryptedContent: EncryptedPayload): Promise<string> {
        const decrypted = await this.encryptionService.decrypt(encryptedContent);
        return decrypted.plaintext.toString('utf8');
    }

    /**
     * Checks if article content needs re-encryption
     * @param {EncryptedPayload} encryptedContent - Encrypted content to check
     * @returns {Promise<boolean>} True if re-encryption needed
     * 
     * @example
     * // Background job to check for old keys
     * const articles = await prisma.article.findMany();
     * for (const article of articles) {
     *   const encrypted = JSON.parse(article.encryptedContent);
     *   const needsRotation = await encryptedArticleService.needsReEncryption(encrypted);
     *   if (needsRotation) {
     *     // Trigger re-encryption
     *   }
     * }
     */
    async needsReEncryption(encryptedContent: EncryptedPayload): Promise<boolean> {
        const canDecrypt = await this.encryptionService.canDecrypt(encryptedContent);
        const currentKeyId = await this.encryptionService.getCurrentKeyId();

        // Needs re-encryption if:
        // 1. Cannot decrypt with current key
        // 2. Using old key ID
        return !canDecrypt || encryptedContent.keyId !== currentKeyId;
    }

    /**
     * Re-encrypts article content with new key
     * @param {string} articleId - Article identifier
     * @param {EncryptedPayload} oldEncrypted - Old encrypted content
     * @param {string} authorId - Author user ID
     * @returns {Promise<EncryptedPayload>} Re-encrypted content
     * 
     * @example
     * // Key rotation job
     * const oldKeyArticles = await prisma.article.findMany({
     *   where: { contentKeyId: { not: currentKeyId } }
     * });
     * 
     * for (const article of oldKeyArticles) {
     *   const oldEncrypted = JSON.parse(article.encryptedContent);
     *   const reEncrypted = await encryptedArticleService.reEncryptArticleContent(
     *     article.id,
     *     oldEncrypted,
     *     article.authorId
     *   );
     *   
     *   await prisma.article.update({
     *     where: { id: article.id },
     *     data: {
     *       encryptedContent: JSON.stringify(reEncrypted),
     *       contentKeyId: reEncrypted.keyId
     *     }
     *   });
     * }
     */
    async reEncryptArticleContent(
        articleId: string,
        oldEncrypted: EncryptedPayload,
        authorId: string,
    ): Promise<EncryptedPayload> {
        return this.encryptionService.reEncrypt(oldEncrypted, {
            articleId,
            authorId,
            dataType: 'article-content',
            environment: process.env.NODE_ENV || 'development',
            rotatedAt: new Date().toISOString(),
        });
    }
}
