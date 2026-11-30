package admin

import (
	"errors"
	"strings"
	"time"

	"github.com/gin-gonic/gin"
)

var (
	errPreciseTimeRangeIncomplete = errors.New("start_time and end_time must be provided together")
	errPreciseTimeRangeFormat     = errors.New("invalid start_time/end_time format, use RFC3339")
	errPreciseTimeRangeOrder      = errors.New("start_time must be before end_time")
)

// parsePreciseTimeRange parses the optional start_time/end_time query
// parameters (RFC3339, end exclusive). When present they take precedence over
// the day-granular start_date/end_date parameters, so admins can narrow usage
// queries to a specific moment instead of whole days.
func parsePreciseTimeRange(c *gin.Context) (start, end time.Time, ok bool, err error) {
	startRaw := strings.TrimSpace(c.Query("start_time"))
	endRaw := strings.TrimSpace(c.Query("end_time"))
	if startRaw == "" && endRaw == "" {
		return time.Time{}, time.Time{}, false, nil
	}
	if startRaw == "" || endRaw == "" {
		return time.Time{}, time.Time{}, false, errPreciseTimeRangeIncomplete
	}
	start, err = time.Parse(time.RFC3339Nano, startRaw)
	if err != nil {
		return time.Time{}, time.Time{}, false, errPreciseTimeRangeFormat
	}
	end, err = time.Parse(time.RFC3339Nano, endRaw)
	if err != nil {
		return time.Time{}, time.Time{}, false, errPreciseTimeRangeFormat
	}
	if !start.Before(end) {
		return time.Time{}, time.Time{}, false, errPreciseTimeRangeOrder
	}
	return start, end, true, nil
}
