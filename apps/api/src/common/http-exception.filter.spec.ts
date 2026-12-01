import { jest } from "@jest/globals";
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  type ArgumentsHost,
} from "@nestjs/common";
import { HttpEnvelopeFilter } from "./http-exception.filter";

function mockHost(
  json: ReturnType<typeof jest.fn>,
  status: ReturnType<typeof jest.fn>,
): ArgumentsHost {
  status.mockReturnValue({ json });
  return {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as ArgumentsHost;
}

describe("HttpEnvelopeFilter", () => {
  const filter = new HttpEnvelopeFilter();

  it("envelope_string_body_http_exception", () => {
    const json = jest.fn();
    const status = jest.fn();
    filter.catch(
      new BadRequestException("plain message"),
      mockHost(json, status),
    );
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      message: "plain message",
    });
  });

  it("envelope_validation_message_array_joined", () => {
    const json = jest.fn();
    const status = jest.fn();
    filter.catch(
      new HttpException(
        {
          statusCode: 400,
          message: ["login should not be empty", "password too short"],
        },
        HttpStatus.BAD_REQUEST,
      ),
      mockHost(json, status),
    );
    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({
      statusCode: 400,
      message: "login should not be empty; password too short",
    });
    expect(json.mock.calls[0]?.[0]).not.toHaveProperty("error");
  });

  it("envelope_object_with_code_preserved", () => {
    const json = jest.fn();
    const status = jest.fn();
    filter.catch(
      new ForbiddenException({
        statusCode: 403,
        message: "Active tracking session already exists",
        code: "ACTIVE_SESSION_EXISTS",
      }),
      mockHost(json, status),
    );
    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledWith({
      statusCode: 403,
      message: "Active tracking session already exists",
      code: "ACTIVE_SESSION_EXISTS",
    });
  });

  it("envelope_unknown_error_falls_back_to_500", () => {
    const json = jest.fn();
    const status = jest.fn();
    filter.catch(new Error("boom"), mockHost(json, status));
    expect(status).toHaveBeenCalledWith(500);
    expect(json).toHaveBeenCalledWith({
      statusCode: 500,
      message: "Internal server error",
    });
  });
});
