/**
 * Result pattern for handling operations that can fail.
 * Provides a type-safe alternative to exceptions.
 */
export class Result<T = void, E = Error> {
  private readonly _success: boolean;
  private readonly _value?: T;
  private readonly _error?: E;

  private constructor(success: boolean, value?: T, error?: E) {
    this._success = success;
    this._value = value;
    this._error = error;
  }

  /**
   * Creates a successful result with a value
   */
  static ok<T>(value: T): Result<T, never> {
    return new Result<T, never>(true, value);
  }

  /**
   * Creates a successful result without a value
   */
  static okVoid(): Result<void, never> {
    return new Result<void, never>(true);
  }

  /**
   * Creates a failed result with an error
   */
  static fail<E>(error: E): Result<never, E> {
    return new Result<never, E>(false, undefined, error);
  }

  /**
   * Returns true if the result is successful
   */
  isSuccess(): this is Result<T, never> {
    return this._success;
  }

  /**
   * Returns true if the result is a failure
   */
  isFailure(): this is Result<never, E> {
    return !this._success;
  }

  /**
   * Gets the value if successful, throws otherwise
   */
  getValue(): T {
    if (!this._success) {
      throw new Error('Cannot get value from failed result');
    }
    return this._value as T;
  }

  /**
   * Gets the error if failed, throws otherwise
   */
  getError(): E {
    if (this._success) {
      throw new Error('Cannot get error from successful result');
    }
    return this._error as E;
  }

  /**
   * Maps the success value to another type
   */
  map<U>(fn: (value: T) => U): Result<U, E> {
    if (this.isSuccess()) {
      return Result.ok(fn(this.getValue()));
    }
    return this as Result<never, E>;
  }

  /**
   * Chains operations that return Results
   */
  andThen<U>(fn: (value: T) => Result<U, E>): Result<U, E> {
    if (this.isFailure()) {
      return this as Result<never, E>;
    }
    return fn(this.getValue());
  }

  /**
   * Recovers from failure by providing a default value
   */
  recover(fn: (error: E) => T): Result<T, never> {
    if (this.isSuccess()) {
      return this as Result<T, never>;
    }
    return Result.ok(fn(this.getError()));
  }

  /**
   * Executes a side effect based on result state
   */
  match<U>(onSuccess: (value: T) => U, onFailure: (error: E) => U): U {
    if (this.isSuccess()) {
      return onSuccess(this.getValue());
    }
    return onFailure(this.getError());
  }
}
