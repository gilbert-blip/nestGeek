/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { CreateArticleDto } from '../models/CreateArticleDto';
import type { UpdateArticleDto } from '../models/UpdateArticleDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class ArticlesService {
    /**
     * Create a new article
     * @returns any Article successfully created.
     * @throws ApiError
     */
    public static articlesControllerCreate({
        xRequestNonce,
        xRequestTimestamp,
        requestBody,
        xFingerprint,
    }: {
        /**
         * Unique UUID per request
         */
        xRequestNonce: string,
        /**
         * Unix epoch milliseconds (within server replay skew window)
         */
        xRequestTimestamp: string,
        requestBody: CreateArticleDto,
        /**
         * Must match login fingerprint when the JWE embeds a fingerprint.
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/articles',
            headers: {
                'X-Fingerprint': xFingerprint,
                'X-Request-Nonce': xRequestNonce,
                'X-Request-Timestamp': xRequestTimestamp,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Unauthorized.`,
            },
        });
    }
    /**
     * Get all articles
     * @returns any Articles retrieved successfully.
     * @throws ApiError
     */
    public static articlesControllerFindAll({
        pageOffset,
        pageLimit,
        published,
        xFingerprint,
    }: {
        /**
         * Page offset for pagination
         */
        pageOffset?: string,
        /**
         * Number of items per page
         */
        pageLimit?: string,
        /**
         * Filter by published status
         */
        published?: string,
        /**
         * Optional at login; if used, send the same value on every authenticated request.
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/articles',
            headers: {
                'X-Fingerprint': xFingerprint,
            },
            query: {
                'page[offset]': pageOffset,
                'page[limit]': pageLimit,
                'published': published,
            },
        });
    }
    /**
     * Get a single article by ID
     * @returns any Article retrieved successfully.
     * @throws ApiError
     */
    public static articlesControllerFindOne({
        id,
        xFingerprint,
    }: {
        id: string,
        /**
         * Optional at login; if used, send the same value on every authenticated request.
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/articles/{id}',
            path: {
                'id': id,
            },
            headers: {
                'X-Fingerprint': xFingerprint,
            },
            errors: {
                404: `Article not found.`,
            },
        });
    }
    /**
     * Update an article
     * @returns any Article successfully updated.
     * @throws ApiError
     */
    public static articlesControllerUpdate({
        id,
        xRequestNonce,
        xRequestTimestamp,
        requestBody,
        xFingerprint,
    }: {
        id: string,
        /**
         * Unique UUID per request
         */
        xRequestNonce: string,
        /**
         * Unix epoch milliseconds (within server replay skew window)
         */
        xRequestTimestamp: string,
        requestBody: UpdateArticleDto,
        /**
         * Must match login fingerprint when the JWE embeds a fingerprint.
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'PATCH',
            url: '/articles/{id}',
            path: {
                'id': id,
            },
            headers: {
                'X-Fingerprint': xFingerprint,
                'X-Request-Nonce': xRequestNonce,
                'X-Request-Timestamp': xRequestTimestamp,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                403: `Access denied.`,
                404: `Article not found.`,
            },
        });
    }
    /**
     * Delete an article
     * @returns any Article successfully deleted.
     * @throws ApiError
     */
    public static articlesControllerRemove({
        id,
        xRequestNonce,
        xRequestTimestamp,
        xFingerprint,
    }: {
        id: string,
        /**
         * Unique UUID per request
         */
        xRequestNonce: string,
        /**
         * Unix epoch milliseconds (within server replay skew window)
         */
        xRequestTimestamp: string,
        /**
         * Must match login fingerprint when the JWE embeds a fingerprint.
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'DELETE',
            url: '/articles/{id}',
            path: {
                'id': id,
            },
            headers: {
                'X-Fingerprint': xFingerprint,
                'X-Request-Nonce': xRequestNonce,
                'X-Request-Timestamp': xRequestTimestamp,
            },
            errors: {
                403: `Access denied.`,
                404: `Article not found.`,
            },
        });
    }
}
