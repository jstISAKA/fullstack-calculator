// Package api exposes the calculator over HTTP as a JSON API.
package api

import (
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"log"
	"net/http"

	"calculator/internal/calculator"
)

// maxBodyBytes is far more than a valid request needs.
const maxBodyBytes = 1024

// Errors caused by the request itself. The calculator package defines the math errors.
var (
	errInvalidBody       = errors.New(`body must be a JSON object with "operation" and numeric "a" and "b"`)
	errUnknownOperation  = errors.New("operation is missing or not supported")
	errMissingOperand    = errors.New("missing number")
	errUnexpectedOperand = errors.New(`sqrt takes only "a"`)
	errNotFound          = errors.New("endpoint not found")
	errMethodNotAllowed  = errors.New("only POST is allowed")
)

// errorResponses maps each known error to its HTTP status and API error code.
var errorResponses = []struct {
	err    error
	status int
	code   string
}{
	{errInvalidBody, http.StatusBadRequest, "INVALID_BODY"},
	{errUnknownOperation, http.StatusBadRequest, "UNKNOWN_OPERATION"},
	{errMissingOperand, http.StatusBadRequest, "MISSING_OPERAND"},
	{errUnexpectedOperand, http.StatusBadRequest, "UNEXPECTED_OPERAND"},
	{errNotFound, http.StatusNotFound, "NOT_FOUND"},
	{errMethodNotAllowed, http.StatusMethodNotAllowed, "METHOD_NOT_ALLOWED"},
	{calculator.ErrDivisionByZero, http.StatusUnprocessableEntity, "DIVISION_BY_ZERO"},
	{calculator.ErrNegativeSqrt, http.StatusUnprocessableEntity, "NEGATIVE_SQRT"},
	{calculator.ErrOverflow, http.StatusUnprocessableEntity, "OVERFLOW"},
	{calculator.ErrUndefined, http.StatusUnprocessableEntity, "UNDEFINED_RESULT"},
}

// binaryOperations holds every operation that takes two numbers.
var binaryOperations = map[string]func(a, b float64) (float64, error){
	"add":        calculator.Add,
	"subtract":   calculator.Subtract,
	"multiply":   calculator.Multiply,
	"divide":     calculator.Divide,
	"power":      calculator.Power,
	"percentage": calculator.Percentage,
}

// calculateRequest uses pointers so that a missing number (nil) differs from 0.
type calculateRequest struct {
	Operation string   `json:"operation"`
	A         *float64 `json:"a"`
	B         *float64 `json:"b"`
}

type calculateResponse struct {
	Result float64 `json:"result"`
}

type errorResponse struct {
	Error errorDetail `json:"error"`
}

type errorDetail struct {
	Code    string `json:"code"`
	Message string `json:"message"`
}

// NewHandler returns the handler that serves all API routes.
func NewHandler() http.Handler {
	mux := http.NewServeMux()
	mux.HandleFunc("POST /api/v1/calculate", handleCalculate)
	// Less specific patterns, so that these errors are JSON as well.
	mux.HandleFunc("/api/v1/calculate", func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Allow", http.MethodPost)
		writeError(w, errMethodNotAllowed)
	})
	mux.HandleFunc("/", func(w http.ResponseWriter, r *http.Request) {
		writeError(w, errNotFound)
	})
	return mux
}

func handleCalculate(w http.ResponseWriter, r *http.Request) {
	request, err := decodeRequest(http.MaxBytesReader(w, r.Body, maxBodyBytes))
	if err != nil {
		writeError(w, err)
		return
	}
	result, err := calculate(request)
	if err != nil {
		writeError(w, err)
		return
	}
	writeJSON(w, http.StatusOK, calculateResponse{Result: result})
}

// decodeRequest reads exactly one JSON object and rejects unknown fields.
func decodeRequest(body io.Reader) (calculateRequest, error) {
	var request calculateRequest
	decoder := json.NewDecoder(body)
	decoder.DisallowUnknownFields()
	if err := decoder.Decode(&request); err != nil {
		return calculateRequest{}, errInvalidBody
	}
	// io.EOF means that nothing follows the object.
	if _, err := decoder.Token(); err != io.EOF {
		return calculateRequest{}, errInvalidBody
	}
	return request, nil
}

// calculate checks the operands and runs the requested operation.
func calculate(request calculateRequest) (float64, error) {
	if request.Operation == "sqrt" {
		if err := requireNumber("a", request.A); err != nil {
			return 0, err
		}
		if request.B != nil {
			return 0, errUnexpectedOperand
		}
		return calculator.Sqrt(*request.A)
	}

	operation, found := binaryOperations[request.Operation]
	if !found {
		return 0, errUnknownOperation
	}
	if err := requireNumber("a", request.A); err != nil {
		return 0, err
	}
	if err := requireNumber("b", request.B); err != nil {
		return 0, err
	}
	return operation(*request.A, *request.B)
}

// requireNumber reports which number is missing. %w wraps errMissingOperand,
// so errors.Is still recognizes it.
func requireNumber(name string, value *float64) error {
	if value == nil {
		return fmt.Errorf("%w: %s", errMissingOperand, name)
	}
	return nil
}

func writeError(w http.ResponseWriter, err error) {
	for _, known := range errorResponses {
		if errors.Is(err, known.err) {
			writeJSON(w, known.status, errorResponse{errorDetail{known.code, err.Error()}})
			return
		}
	}
	// Log unexpected errors, but do not show their details to the client.
	log.Printf("unexpected error: %v", err)
	writeJSON(w, http.StatusInternalServerError, errorResponse{errorDetail{"INTERNAL_ERROR", "unexpected server error"}})
}

func writeJSON(w http.ResponseWriter, status int, body any) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	if err := json.NewEncoder(w).Encode(body); err != nil {
		log.Printf("write response: %v", err)
	}
}
