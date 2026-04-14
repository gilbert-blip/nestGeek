/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { LoginDto } from '../models/LoginDto';
import type { RegisterDto } from '../models/RegisterDto';
import type { CancelablePromise } from '../core/CancelablePromise';
import { OpenAPI } from '../core/OpenAPI';
import { request as __request } from '../core/request';
export class AuthService {
    /**
     * Register a new user
     * @returns any User successfully registered.
     * @throws ApiError
     */
    public static authControllerRegister({
        requestBody,
    }: {
        requestBody: RegisterDto,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/auth/register',
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                400: `Bad Request.`,
            },
        });
    }
    /**
     * Login user
     * **Prerequisites:** A user must already exist in the database (use **POST /auth/register** first, or run `npm run prisma:seed` for demo user `john.doe@example.com` / `password123`).
     *
     * **Authorize panel:** Leave **JWT-auth (Bearer)** empty — you get the JWE `access_token` *from this response*. **fingerprint** is optional.
     *
     * **Request body:** JSON with `email` and `password` exactly as stored (case-sensitive email).
     * @returns any User successfully logged in.
     * @throws ApiError
     */
    public static authControllerLogin({
        requestBody,
        xFingerprint,
    }: {
        requestBody: LoginDto,
        /**
         * Stable client fingerprint string; stored in the JWE when present
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'POST',
            url: '/auth/login',
            headers: {
                'X-Fingerprint': xFingerprint,
            },
            body: requestBody,
            mediaType: 'application/json',
            errors: {
                401: `Unauthorized.`,
            },
        });
    }
    /**
     * Get user profile
     * @returns any User profile retrieved successfully.
     * @throws ApiError
     */
    public static authControllerGetProfile({
        xFingerprint,
    }: {
        /**
         * Optional at login; if used, send the same value on every authenticated request.
         */
        xFingerprint?: string,
    }): CancelablePromise<any> {
        return __request(OpenAPI, {
            method: 'GET',
            url: '/auth/profile',
            headers: {
                'X-Fingerprint': xFingerprint,
            },
            errors: {
                401: `Unauthorized.`,
            },
        });
    }
}
