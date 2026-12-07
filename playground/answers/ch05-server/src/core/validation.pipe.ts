import {
  BadRequestException,
  ValidationPipe,
  type ValidationError,
} from '@nestjs/common';

const flatten = (errors: ValidationError[], prefix = ''): object[] =>
  errors.flatMap((e) => {
    const field = prefix + e.property;
    return [
      ...(e.constraints
        ? [{ field, errors: Object.values(e.constraints) }]
        : []),
      ...flatten(e.children ?? [], `${field}.`),
    ];
  });

export const createValidationPipe = () =>
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new BadRequestException({
        message: 'Validation failed',
        details: flatten(errors),
      }),
  });
