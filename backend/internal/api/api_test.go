package api

import (
	"encoding/json"
	"errors"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestCalculateSuccess(t *testing.T) {
	tests := []struct {
		name string
		body string
		want float64
	}{
		{"add", `{"operation":"add","a":5,"b":3}`, 8},
		{"zero is a valid operand", `{"operation":"add","a":5,"b":0}`, 5},
		{"zero result is returned", `{"operation":"add","a":0,"b":0}`, 0},
		{"result is not rounded", `{"operation":"add","a":0.1,"b":0.2}`, 0.30000000000000004},
		{"subtract", `{"operation":"subtract","a":5,"b":3}`, 2},
		{"multiply", `{"operation":"multiply","a":5,"b":3}`, 15},
		{"divide", `{"operation":"divide","a":10,"b":4}`, 2.5},
		{"power", `{"operation":"power","a":2,"b":3}`, 8},
		{"percentage", `{"operation":"percentage","a":20,"b":150}`, 30},
		{"sqrt", `{"operation":"sqrt","a":9}`, 3},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			response := send(http.MethodPost, "/api/v1/calculate", tt.body)
			assertStatusAndType(t, response, http.StatusOK)

			// A pointer proves that "result" is present, even when it is 0.
			var got struct{ Result *float64 }
			decode(t, response, &got)
			if got.Result == nil {
				t.Fatal("result is missing")
			}
			if *got.Result != tt.want {
				t.Errorf("got result %v, want %v", *got.Result, tt.want)
			}
		})
	}
}

func TestCalculateErrors(t *testing.T) {
	tests := []struct {
		name       string
		body       string
		wantStatus int
		wantCode   string
	}{
		{"empty body", ``, 400, "INVALID_BODY"},
		{"malformed JSON", `{"operation":`, 400, "INVALID_BODY"},
		{"operand is a string", `{"operation":"add","a":"5","b":3}`, 400, "INVALID_BODY"},
		{"operand does not fit in float64", `{"operation":"add","a":1e400,"b":3}`, 400, "INVALID_BODY"},
		{"unknown field", `{"operation":"add","a":5,"b":3,"c":1}`, 400, "INVALID_BODY"},
		{"more than one JSON value", `{"operation":"add","a":5,"b":3} {}`, 400, "INVALID_BODY"},
		{"body is too large", `{"operation":"` + strings.Repeat("x", maxBodyBytes) + `"}`, 400, "INVALID_BODY"},

		{"missing operation", `{"a":5,"b":3}`, 400, "UNKNOWN_OPERATION"},
		{"unknown operation", `{"operation":"modulo","a":5,"b":3}`, 400, "UNKNOWN_OPERATION"},
		{"missing a", `{"operation":"add","b":3}`, 400, "MISSING_OPERAND"},
		{"missing b", `{"operation":"add","a":5}`, 400, "MISSING_OPERAND"},
		{"null b", `{"operation":"add","a":5,"b":null}`, 400, "MISSING_OPERAND"},
		{"sqrt without a", `{"operation":"sqrt"}`, 400, "MISSING_OPERAND"},
		{"sqrt with b", `{"operation":"sqrt","a":9,"b":0}`, 400, "UNEXPECTED_OPERAND"},

		{"division by zero", `{"operation":"divide","a":10,"b":0}`, 422, "DIVISION_BY_ZERO"},
		{"negative square root", `{"operation":"sqrt","a":-1}`, 422, "NEGATIVE_SQRT"},
		{"overflow", `{"operation":"multiply","a":1e200,"b":1e200}`, 422, "OVERFLOW"},
		{"undefined result", `{"operation":"power","a":-8,"b":0.5}`, 422, "UNDEFINED_RESULT"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			response := send(http.MethodPost, "/api/v1/calculate", tt.body)
			assertError(t, response, tt.wantStatus, tt.wantCode)
		})
	}
}

func TestMissingOperandIsNamed(t *testing.T) {
	tests := []struct {
		name string
		body string
		want string
	}{
		{"missing a", `{"operation":"add","b":3}`, "missing number: a"},
		{"missing b", `{"operation":"add","a":5}`, "missing number: b"},
		{"sqrt without a", `{"operation":"sqrt"}`, "missing number: a"},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			response := send(http.MethodPost, "/api/v1/calculate", tt.body)

			var got struct{ Error struct{ Message string } }
			decode(t, response, &got)
			if got.Error.Message != tt.want {
				t.Errorf("got message %q, want %q", got.Error.Message, tt.want)
			}
		})
	}
}

func TestWrongMethod(t *testing.T) {
	response := send(http.MethodGet, "/api/v1/calculate", "")
	assertError(t, response, http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED")
	if got := response.Header().Get("Allow"); got != http.MethodPost {
		t.Errorf("got Allow header %q, want POST", got)
	}
}

func TestUnknownPath(t *testing.T) {
	response := send(http.MethodGet, "/api/v1/unknown", "")
	assertError(t, response, http.StatusNotFound, "NOT_FOUND")
}

func TestUnexpectedErrorHidesDetails(t *testing.T) {
	response := httptest.NewRecorder()
	writeError(response, errors.New("secret detail"))
	if strings.Contains(response.Body.String(), "secret detail") {
		t.Error("response leaks the internal error")
	}
	assertError(t, response, http.StatusInternalServerError, "INTERNAL_ERROR")
}

// send passes a request straight to the handler, without opening a network port.
func send(method, path, body string) *httptest.ResponseRecorder {
	request := httptest.NewRequest(method, path, strings.NewReader(body))
	response := httptest.NewRecorder()
	NewHandler().ServeHTTP(response, request)
	return response
}

func assertError(t *testing.T, response *httptest.ResponseRecorder, wantStatus int, wantCode string) {
	t.Helper()
	assertStatusAndType(t, response, wantStatus)

	var got struct {
		Error struct{ Code, Message string }
	}
	decode(t, response, &got)
	if got.Error.Code != wantCode {
		t.Errorf("got code %q, want %q", got.Error.Code, wantCode)
	}
	if got.Error.Message == "" {
		t.Error("error message is empty")
	}
}

func assertStatusAndType(t *testing.T, response *httptest.ResponseRecorder, wantStatus int) {
	t.Helper()
	if response.Code != wantStatus {
		t.Fatalf("got status %d, want %d; body: %s", response.Code, wantStatus, response.Body)
	}
	if got := response.Header().Get("Content-Type"); got != "application/json" {
		t.Errorf("got Content-Type %q, want application/json", got)
	}
}

func decode(t *testing.T, response *httptest.ResponseRecorder, target any) {
	t.Helper()
	if err := json.Unmarshal(response.Body.Bytes(), target); err != nil {
		t.Fatalf("response is not valid JSON: %v", err)
	}
}
