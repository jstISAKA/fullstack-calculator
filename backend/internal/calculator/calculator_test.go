package calculator

import (
	"errors"
	"math"
	"testing"
)

func TestBinaryOperations(t *testing.T) {
	tests := []struct {
		name      string
		operation func(a, b float64) (float64, error)
		a, b      float64
		want      float64
		wantErr   error
	}{
		{name: "add", operation: Add, a: 2, b: 3, want: 5},
		{name: "add zero", operation: Add, a: 5, b: 0, want: 5},
		{name: "add keeps the raw float64 result", operation: Add, a: 0.1, b: 0.2, want: 0.30000000000000004},
		{name: "add overflow", operation: Add, a: math.MaxFloat64, b: math.MaxFloat64, wantErr: ErrOverflow},

		{name: "subtract", operation: Subtract, a: 2, b: 3, want: -1},
		{name: "subtract overflow", operation: Subtract, a: -math.MaxFloat64, b: math.MaxFloat64, wantErr: ErrOverflow},

		{name: "multiply", operation: Multiply, a: -4, b: 2.5, want: -10},
		{name: "multiply very small numbers", operation: Multiply, a: 1e-100, b: 1e-100, want: 1e-200},
		{name: "multiply overflow", operation: Multiply, a: 1e200, b: 1e200, wantErr: ErrOverflow},

		{name: "divide", operation: Divide, a: 10, b: 4, want: 2.5},
		{name: "divide zero by a number", operation: Divide, a: 0, b: 5, want: 0},
		{name: "divide by zero", operation: Divide, a: 10, b: 0, wantErr: ErrDivisionByZero},
		{name: "divide zero by zero", operation: Divide, a: 0, b: 0, wantErr: ErrDivisionByZero},
		{name: "divide overflow", operation: Divide, a: 1e300, b: 1e-300, wantErr: ErrOverflow},

		{name: "power", operation: Power, a: 2, b: 10, want: 1024},
		{name: "power with negative exponent", operation: Power, a: 2, b: -1, want: 0.5},
		{name: "power zero to the zero", operation: Power, a: 0, b: 0, want: 1},
		{name: "power zero to a negative exponent", operation: Power, a: 0, b: -1, wantErr: ErrDivisionByZero},
		{name: "power negative base with fractional exponent", operation: Power, a: -8, b: 0.5, wantErr: ErrUndefined},
		{name: "power overflow", operation: Power, a: 10, b: 400, wantErr: ErrOverflow},

		{name: "percentage", operation: Percentage, a: 20, b: 150, want: 30},
		{name: "percentage multiplies before dividing", operation: Percentage, a: 7, b: 100, want: 7},
		{name: "percentage of zero", operation: Percentage, a: 20, b: 0, want: 0},
		{name: "percentage with large intermediate product", operation: Percentage, a: 50, b: math.MaxFloat64, want: math.MaxFloat64 / 2},
		{name: "percentage overflow", operation: Percentage, a: 200, b: math.MaxFloat64, wantErr: ErrOverflow},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := tt.operation(tt.a, tt.b)
			assertResult(t, got, err, tt.want, tt.wantErr)
		})
	}
}

func TestSqrt(t *testing.T) {
	tests := []struct {
		name    string
		a       float64
		want    float64
		wantErr error
	}{
		{name: "perfect square", a: 9, want: 3},
		{name: "zero", a: 0, want: 0},
		{name: "negative number", a: -1, wantErr: ErrNegativeSqrt},
	}

	for _, tt := range tests {
		t.Run(tt.name, func(t *testing.T) {
			got, err := Sqrt(tt.a)
			assertResult(t, got, err, tt.want, tt.wantErr)
		})
	}
}

// 0 == -0 in Go, so the sign needs its own check.
func TestNegativeZeroIsNormalized(t *testing.T) {
	got, err := Multiply(0, -5)
	assertResult(t, got, err, 0, nil)
	if math.Signbit(got) {
		t.Error("got -0, want 0")
	}
}

func assertResult(t *testing.T, got float64, err error, want float64, wantErr error) {
	t.Helper()
	if !errors.Is(err, wantErr) {
		t.Fatalf("got error %v, want %v", err, wantErr)
	}
	if got != want {
		t.Errorf("got %v, want %v", got, want)
	}
}
