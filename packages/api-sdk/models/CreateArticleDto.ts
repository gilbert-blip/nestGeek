/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type CreateArticleDto = {
    /**
     * Article title - required
     */
    title: string;
    /**
     * Article content - optional
     */
    content?: string;
    /**
     * Publication status - defaults to draft (false)
     */
    published?: boolean;
};

