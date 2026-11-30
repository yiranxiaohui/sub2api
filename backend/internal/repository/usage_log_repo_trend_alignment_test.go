package repository

import (
	"testing"
	"time"

	"github.com/Wei-Shaw/sub2api/internal/pkg/timezone"
	"github.com/stretchr/testify/require"
)

func TestTrendRangeAlignsWithAggregateBuckets(t *testing.T) {
	loc := timezone.Location()
	at := func(day, hour, minute, second int) time.Time {
		return time.Date(2026, 11, day, hour, minute, second, 0, loc)
	}

	// Whole days fit both bucket sizes.
	require.True(t, trendRangeAlignsWithAggregateBuckets(at(28, 0, 0, 0), at(29, 0, 0, 0), "day"))
	require.True(t, trendRangeAlignsWithAggregateBuckets(at(28, 0, 0, 0), at(29, 0, 0, 0), "hour"))

	// Whole hours fit hourly buckets but would be widened to full days.
	require.True(t, trendRangeAlignsWithAggregateBuckets(at(28, 15, 0, 0), at(28, 17, 0, 0), "hour"))
	require.False(t, trendRangeAlignsWithAggregateBuckets(at(28, 15, 0, 0), at(28, 17, 0, 0), "day"))

	// Minute/second precision must be answered from raw usage_logs.
	require.False(t, trendRangeAlignsWithAggregateBuckets(at(28, 15, 31, 0), at(28, 16, 0, 0), "hour"))
	require.False(t, trendRangeAlignsWithAggregateBuckets(at(28, 15, 0, 0), at(28, 15, 32, 1), "hour"))
	require.False(t, trendRangeAlignsWithAggregateBuckets(at(28, 0, 0, 0), at(28, 15, 31, 52), "day"))
}
