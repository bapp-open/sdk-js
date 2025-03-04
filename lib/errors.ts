export class BappAutoApiError extends Error {
  type: string;

  constructor(message: string, type = "BappAutoApiError") {
    super(`${type}: ${message}`);
    this.type = type;
  }
}

export class BappAutoApiUsageError extends BappAutoApiError {
  constructor(message: string) {
    super(message, "BappAutoApiUsageError");
  }
}
