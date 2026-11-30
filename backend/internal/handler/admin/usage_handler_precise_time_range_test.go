package admin

import (
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"github.com/gin-gonic/gin"
	"github.com/stretchr/testify/require"
)

func TestAdminUsageListPreciseTimeRangeOverridesDates(t *testing.T) {
	repo := &adminUsageRepoCapture{}
	router := newAdminUsageRequestTypeTestRouter(repo)

	req := httptest.NewRequest(http.MethodGet,
		"/admin/usage?start_date=2026-11-28&end_date=2026-11-28&timezone=Asia/Shanghai"+
			"&start_time=2026-11-28T07:31:00Z&end_time=2026-11-28T07:33:00.500Z", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	require.Equal(t, http.StatusOK, rec.Code)
	require.NotNil(t, repo.listFilters.StartTime)
	require.NotNil(t, repo.listFilters.EndTime)
	require.True(t, repo.listFilters.StartTime.Equal(time.Date(2026, 11, 28, 7, 31, 0, 0, time.UTC)))
	require.True(t, repo.listFilters.EndTime.Equal(time.Date(2026, 11, 28, 7, 33, 0, 500_000_000, time.UTC)))
}

func TestAdminUsageListKeepsDateRangeWithoutPreciseTimes(t *testing.T) {
	repo := &adminUsageRepoCapture{}
	router := newAdminUsageRequestTypeTestRouter(repo)

	req := httptest.NewRequest(http.MethodGet, "/admin/usage?start_date=2026-11-28&end_date=2026-11-28&timezone=Asia/Shanghai", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	require.Equal(t, http.StatusOK, rec.Code)
	loc, err := time.LoadLocation("Asia/Shanghai")
	require.NoError(t, err)
	require.True(t, repo.listFilters.StartTime.Equal(time.Date(2026, 11, 28, 0, 0, 0, 0, loc)))
	require.True(t, repo.listFilters.EndTime.Equal(time.Date(2026, 11, 29, 0, 0, 0, 0, loc)))
}

func TestAdminUsageStatsPreciseTimeRangeOverridesDates(t *testing.T) {
	repo := &adminUsageRepoCapture{}
	router := newAdminUsageRequestTypeTestRouter(repo)

	req := httptest.NewRequest(http.MethodGet,
		"/admin/usage/stats?nocache=1&start_date=2026-11-28&end_date=2026-11-28"+
			"&start_time=2026-11-28T15:31:00%2B08:00&end_time=2026-11-28T15:32:00%2B08:00", nil)
	rec := httptest.NewRecorder()
	router.ServeHTTP(rec, req)

	require.Equal(t, http.StatusOK, rec.Code)
	require.True(t, repo.statsFilters.StartTime.Equal(time.Date(2026, 11, 28, 7, 31, 0, 0, time.UTC)))
	require.True(t, repo.statsFilters.EndTime.Equal(time.Date(2026, 11, 28, 7, 32, 0, 0, time.UTC)))
}

func TestAdminUsagePreciseTimeRangeRejectsInvalidInput(t *testing.T) {
	repo := &adminUsageRepoCapture{}
	router := newAdminUsageRequestTypeTestRouter(repo)

	for _, query := range []string{
		"start_time=2026-11-28T07:31:00Z",
		"end_time=2026-11-28T07:31:00Z",
		"start_time=2026-11-28%2015:31&end_time=2026-11-28T07:32:00Z",
		"start_time=2026-11-28T07:32:00Z&end_time=2026-11-28T07:32:00Z",
		"start_time=2026-11-28T07:33:00Z&end_time=2026-11-28T07:32:00Z",
	} {
		for _, path := range []string{"/admin/usage", "/admin/usage/stats"} {
			req := httptest.NewRequest(http.MethodGet, path+"?nocache=1&"+query, nil)
			rec := httptest.NewRecorder()
			router.ServeHTTP(rec, req)
			require.Equal(t, http.StatusBadRequest, rec.Code, "%s?%s", path, query)
		}
	}
}

func TestDashboardParseTimeRangePrefersPreciseTimes(t *testing.T) {
	gin.SetMode(gin.TestMode)

	newContext := func(rawQuery string) *gin.Context {
		c, _ := gin.CreateTestContext(httptest.NewRecorder())
		c.Request = httptest.NewRequest(http.MethodGet, "/admin/dashboard/trend?"+rawQuery, nil)
		return c
	}

	start, end := parseTimeRange(newContext(
		"start_date=2026-11-28&end_date=2026-11-28&timezone=Asia/Shanghai" +
			"&start_time=2026-11-28T07:31:00Z&end_time=2026-11-28T07:41:00Z"))
	require.True(t, start.Equal(time.Date(2026, 11, 28, 7, 31, 0, 0, time.UTC)))
	require.True(t, end.Equal(time.Date(2026, 11, 28, 7, 41, 0, 0, time.UTC)))

	// An invalid precise range falls back to the day range instead of failing the chart.
	loc, err := time.LoadLocation("Asia/Shanghai")
	require.NoError(t, err)
	start, end = parseTimeRange(newContext(
		"start_date=2026-11-28&end_date=2026-11-28&timezone=Asia/Shanghai&start_time=2026-11-28T07:31:00Z"))
	require.True(t, start.Equal(time.Date(2026, 11, 28, 0, 0, 0, 0, loc)))
	require.True(t, end.Equal(time.Date(2026, 11, 29, 0, 0, 0, 0, loc)))
}
