class ApiError extends Error {
    constructor(statusCode, message) {
        super(message);

        this.statusCode = statusCode;
        this.message = message;
        this.success = false;
    }

    toJSON() {
        return {
            statusCode: this.statusCode,
            message: this.message,
            success: this.success
        };
    }
}

export { ApiError };