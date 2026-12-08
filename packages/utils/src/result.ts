// Inspired by Rust's Result, and tries to follow its conventions

/**
 * The outcome of what may fail: its value, or its error
 * @typeParam T The value when it succeeds
 * @typeParam E The error when it fails, of any type, not only an `Error`
 */
export type Result<T, E> = { isOk: true; value: T } | { isOk: false; error: E };

/** A success with its value */
export const ok = <T>(value: T): Result<T, never> => {
    return { isOk: true, value };
};

/** A failure with its error */
export const err = <E>(error: E): Result<never, E> => {
    return { isOk: false, error };
};
