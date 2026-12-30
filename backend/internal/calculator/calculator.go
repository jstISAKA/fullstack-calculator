// Package calculator contains the arithmetic of the application.
// It knows nothing about HTTP or JSON, and expects finite operands.
package calculator

import (
	"errors"
	"math"
)

// Errors returned when an operation has no usable result.
var (
	ErrDivisionByZero = errors.New("division by zero")
	ErrNegativeSqrt   = errors.New("square root of a negative number")
	ErrOverflow       = errors.New("result is too large")
	ErrUndefined      = errors.New("result is not a real number")
)

// Add returns a + b.
func Add(a, b float64) (float64, error) {
	return checkResult(a + b)
}

// Subtract returns a - b.
func Subtract(a, b float64) (float64, error) {
	return checkResult(a - b)
}

// Multiply returns a * b.
func Multiply(a, b float64) (float64, error) {
	return checkResult(a * b)
}

// Divide returns a / b.
func Divide(a, b float64) (float64, error) {
	if b == 0 {
		return 0, ErrDivisionByZero
	}
	return checkResult(a / b)
}

// Power returns a raised to the power of b.
func Power(a, b float64) (float64, error) {
	// A negative exponent means 1 / a^|b|, so a zero base divides by zero.
	if a == 0 && b < 0 {
		return 0, ErrDivisionByZero
	}
	return checkResult(math.Pow(a, b))
}

// Sqrt returns the square root of a.
func Sqrt(a float64) (float64, error) {
	if a < 0 {
		return 0, ErrNegativeSqrt
	}
	return checkResult(math.Sqrt(a))
}

// Percentage returns a percent of b.
func Percentage(a, b float64) (float64, error) {
	// Multiplying first is more accurate: 7% of 100 is exactly 7.
	product := a * b
	if math.IsInf(product, 0) {
		// The product overflowed, but the final result may still fit.
		return checkResult(a / 100 * b)
	}
	return checkResult(product / 100)
}

// checkResult turns the special float64 values into errors,
// because JSON cannot represent infinity or NaN.
func checkResult(result float64) (float64, error) {
	if math.IsNaN(result) {
		return 0, ErrUndefined
	}
	if math.IsInf(result, 0) {
		return 0, ErrOverflow
	}
	if result == 0 {
		return 0, nil // Also turns -0 into 0.
	}
	return result, nil
}
