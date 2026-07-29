/**
 * Either type for representing a value that can be one of two types.
 * Convention: Left is error/failure, Right is success/value
 */
export class Left<L, R> {
  readonly value: L;

  constructor(value: L) {
    this.value = value;
  }

  isLeft(): this is Left<L, R> {
    return true;
  }

  isRight(): this is Right<L, R> {
    return false;
  }
}

export class Right<L, R> {
  readonly value: R;

  constructor(value: R) {
    this.value = value;
  }

  isLeft(): this is Left<L, R> {
    return false;
  }

  isRight(): this is Right<L, R> {
    return true;
  }
}

export type Either<L, R> = Left<L, R> | Right<L, R>;

/**
 * Helper functions for Either
 */
export const EitherUtils = {
  left: <L, R>(value: L): Either<L, R> => new Left(value),
  right: <L, R>(value: R): Either<L, R> => new Right(value),

  /**
   * Map over the right value
   */
  map: <L, R, U>(either: Either<L, R>, fn: (r: R) => U): Either<L, U> => {
    if (either.isRight()) {
      return new Right(fn(either.value));
    }
    return either as Left<L, U>;
  },

  /**
   * Map over the left value
   */
  mapLeft: <L, R, U>(either: Either<L, R>, fn: (l: L) => U): Either<U, R> => {
    if (either.isLeft()) {
      return new Left(fn(either.value));
    }
    return either as Right<U, R>;
  },

  /**
   * Chain operations returning Either
   */
  andThen: <L, R, U>(
    either: Either<L, R>,
    fn: (r: R) => Either<L, U>
  ): Either<L, U> => {
    if (either.isRight()) {
      return fn(either.value);
    }
    return either;
  },

  /**
   * Get the value or throw
   */
  getRight: <L, R>(either: Either<L, R>): R => {
    if (either.isRight()) {
      return either.value;
    }
    throw new Error('Called getRight on Left');
  },

  /**
   * Get the left value or throw
   */
  getLeft: <L, R>(either: Either<L, R>): L => {
    if (either.isLeft()) {
      return either.value;
    }
    throw new Error('Called getLeft on Right');
  },
};
