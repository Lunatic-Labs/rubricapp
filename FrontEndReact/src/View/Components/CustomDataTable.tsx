import React from 'react';
import {
  Box,
  createTheme,
  ThemeProvider,
  useMediaQuery,
  TextField,
  InputAdornment,
  IconButton,
  Typography,
  Stack,
  Paper,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import {
  DataGrid,
  DataGridProps,
  GridColDef,
  GridRenderCellParams,
  GridToolbarContainer,
  GridToolbarFilterButton,
  GridToolbarQuickFilter,
  useGridApiRef,
} from '@mui/x-data-grid';

interface CustomDataTableProps {
  data: object[];
  columns: GridColDef[];
  getRowId: (row: any) => string | number;
  height?: string;
  toolbarVisible?: boolean;
  options?: Partial<DataGridProps>;
}

// Numbered from 1 like the old :nth-of-type selectors, so the first row on
// each page is still the "odd" color.
const ODD_ROW_CLASS = 'CustomDataTable-oddRow';
const EVEN_ROW_CLASS = 'CustomDataTable-evenRow';

// Same breakpoint the rest of the app's mobile-specific CSS uses (SBStyles.css)
// and the old mui-datatables wrapper used for its "vertical" mode.
const MOBILE_BREAKPOINT = '(max-width:600px)';

const customTheme = createTheme({
  spacing: 4,
  components: {
    MuiDataGrid: {
      styleOverrides: {
        root: {
          border: 'none',
          boxShadow: '0 0 0.3em var(--box-shadow)',
          // v7 paints the header container (and the scrollbar filler beside it)
          // from this variable, so set it to keep the header a solid blue.
          '--DataGrid-containerBackground': 'var(--table-header)',
        },
        columnHeaders: {
          backgroundColor: 'var(--table-header)',
        },
        columnHeader: {
          fontSize: '1.2rem',
          padding: '.01rem .3rem',
          color: 'var(--table-text)',
          backgroundColor: 'var(--table-header)',
        },
        columnHeaderTitle: {
          color: 'var(--table-text)',
          whiteSpace: 'normal',
          lineHeight: '1.2',
          overflow: 'visible',
          textOverflow: 'clip',
        },
        columnHeaderTitleContainer: {
          overflow: 'visible',
        },
        columnHeaderTitleContainerContent: {
          overflow: 'visible',
        },
        // Columns aren't resizable (see disableColumnResize below), so the
        // separator is purely decorative — drop it for a solid header bar.
        columnSeparator: {
          display: 'none',
        },
        cell: {
          fontSize: '1.5rem',
          padding: '0 .3rem',
          display: 'flex',
          alignItems: 'center',
          color: 'var(--table-text)',
          whiteSpace: 'normal',
          wordBreak: 'break-word',
          lineHeight: '1.2',
        },
        // Striping keys off classes set in getRowClassName (below) rather than
        // :nth-of-type — the grid virtualizes rows, so a row's DOM position
        // shifts as rows scroll out of view and the colors would flip.
        row: {
          [`&.${EVEN_ROW_CLASS}`]: {
            backgroundColor: 'var(--light_grey_ADA)',
            '&:hover': {
              backgroundColor: 'var(--light_grey_hover)',
            },
          },
          [`&.${ODD_ROW_CLASS}`]: {
            backgroundColor: 'var(--table-odd-row)',
            '&:hover': {
              backgroundColor: 'var(--table-odd-row-hover)',
            },
          },
        },
        toolbarContainer: {
          backgroundColor: 'var(--table-toolbar)',
          color: 'var(--table-text)',
          padding: '.5rem',
          justifyContent: 'flex-start',
        },
        footerContainer: {
          padding: '.01rem .5rem',
          fontSize: '1rem',
          backgroundColor: 'var(--table-toolbar)',
          color: 'var(--table-text)',
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          width: '100%',
          maxWidth: '100%',
          overflowX: 'hidden',
          boxSizing: 'border-box'
        }
      }
    },
    MuiMenu: {
      styleOverrides: {
        paper: {
          width: 'auto',
          maxWidth: 'none',
        },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: {
          fontSize: "1.2rem",
          padding: ".01rem .5rem",
          margin: ".01rem",
          color: "var(--table-text)",
          backgroundColor: "transparent",
          '&:hover': {
            backgroundColor: "var(--light_grey_hover)",
          },
        },
        text: {
          color: "var(--table-text)",
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          color: "var(--table-text)",
          '&:hover': {
            backgroundColor: "var(--light_grey_hover)",
          },
        },
      },
    },
    MuiToolbar: {
      styleOverrides: {
        root: {
          padding: ".01rem .5rem",
          margin: ".01rem",
          fontSize: "1rem",
          backgroundColor: "var(--table-toolbar)",
          color: "var(--table-text)",
        },
      },
    },
    MuiTypography: {
      defaultProps: {
        color: "inherit",
      },
      styleOverrides: {
        root: {
          color: "var(--table-text)",
        },
        body2: {
          color: "var(--table-text)",
        },
      },
    },
    MuiInputBase: {
      styleOverrides: {
        root: {
          fontSize: "1rem",
          padding: ".01rem .5rem",
          color: "var(--table-text)",
          backgroundColor: "var(--dropdown-bg)",
        },
        input: {
          color: "var(--table-text)",
        },
      },
    },
    MuiInput: {
      styleOverrides: {
        root: {
          color: "var(--table-text)",
        },
        input: {
          color: "var(--table-text)",
        },
        underline: {
          '&:before': {
            borderBottomColor: "var(--table-border)",
          },
          '&:hover:not(.Mui-disabled):before': {
            borderBottomColor: "var(--table-border)",
          },
          '&:after': {
            borderBottomColor: "var(--table-border)",
          },
        },
      },
    },
    MuiFormLabel: {
      styleOverrides: {
        root: {
          color: "var(--table-text)",
        },
      },
    },
    MuiTablePagination: {
      styleOverrides: {
        root: {
          width: '100%',
          overflowX: 'hidden',
        },
        toolbar: {
          flexWrap: 'wrap',
          padding: '4px 0px',
          justifyContent: 'flex-end',
          width: '100%',
          gap: '4px',
          minHeight: 'unset',
        },
        spacer: {
          display: 'none',
        },
        selectLabel: {
          fontSize: '0.75rem',
          margin: '0px',
        },
        displayedRows: {
          fontSize: '0.75rem',
          margin: '0px',
        },
        actions: {
          marginLeft: '0px',
          flexShrink: 0,
        }
      }
    },
  },
});

// Search box on the left; Filters button pushed to the right. The "..." menu
// that used to sit next to Filters (density + CSV/print export) is gone.
// Pages that override the toolbar slot can wrap this and pass extra controls
// as children, which render just after the search box.
export const CustomToolbar = ({ children }: { children?: React.ReactNode }) => {
  return (
    <GridToolbarContainer>
      <GridToolbarQuickFilter />
      {children}
      <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center' }}>
        <GridToolbarFilterButton
          slotProps={{
            // Without label text, the startIcon's own right margin would
            // otherwise leave the icon looking off-center in the button.
            button: { sx: { minWidth: 'unset', '& .MuiButton-startIcon': { margin: 0 } } },
          }}
        />
      </Box>
    </GridToolbarContainer>
  );
};

const TOOLBAR_HEIGHT = 52;
// Tall enough for a wrapped two-line header title (see columnHeaderTitle's
// whiteSpace: 'normal' override above) plus the header cell's padding.
const COLUMN_HEADER_HEIGHT = 56;
const FOOTER_HEIGHT = 52;
const ROW_HEIGHT_ESTIMATE = 44;
const EMPTY_STATE_HEIGHT = 120;

const defaultOptions: Partial<DataGridProps> = {
  disableRowSelectionOnClick: true,
  pageSizeOptions: [10, 25, 50],
  initialState: {
    pagination: { paginationModel: { pageSize: 10 } },
  },
  getRowHeight: () => 'auto',
  columnHeaderHeight: COLUMN_HEADER_HEIGHT,
  disableColumnResize: true,
  slots: {
    toolbar: CustomToolbar,
  },
  // The filter button's label text is blanked out so only its icon (and
  // active-filter-count badge) shows in the toolbar; its tooltip and
  // aria-label still say "Filters" for accessibility.
  localeText: {
    toolbarFilters: '',
  },
};

// The mobile card view renders each column as its own labeled row, outside
// the grid's own cell-rendering machinery, so a column's renderCell/
// valueFormatter is invoked with a minimal stand-in object carrying only the
// fields any renderCell in this codebase actually reads (id, value, row) —
// the same kind of narrow adapter as LibAdapters/MUIDataTable.tsx used for
// the old table library.
const renderCardValue = (column: GridColDef, row: object, rowId: string | number): React.ReactNode => {
  const rawValue = (row as Record<string, unknown>)[column.field];
  if (column.renderCell) {
    const params = {
      id: rowId,
      field: column.field,
      value: rawValue,
      formattedValue: rawValue,
      row,
    } as unknown as GridRenderCellParams;
    return column.renderCell(params);
  }
  if (column.valueFormatter) {
    const formatter = column.valueFormatter as (value: unknown, row: unknown, col: unknown, apiRef: unknown) => unknown;
    return String(formatter(rawValue, row, column, undefined));
  }
  return rawValue == null ? '' : String(rawValue);
};

const CustomDataTable = ({ data, columns, getRowId, height = "70vh", toolbarVisible, options }: CustomDataTableProps) => {
  const gridOptions: Partial<DataGridProps> = {
    ...defaultOptions,
    ...options,
    slots: { ...defaultOptions.slots, ...options?.slots },
    slotProps: { ...defaultOptions.slotProps, ...options?.slotProps },
    localeText: { ...defaultOptions.localeText, ...options?.localeText },
    // Stripe by the row's index within the current page, which stays stable
    // while scrolling; any page-supplied class names are kept alongside.
    getRowClassName: (params) => {
      const stripeClass = params.indexRelativeToCurrentPage % 2 === 0 ? ODD_ROW_CLASS : EVEN_ROW_CLASS;
      const extraClass = options?.getRowClassName?.(params);
      return extraClass ? `${stripeClass} ${extraClass}` : stripeClass;
    },
  };

  // MUI's native `flex` always grows from a flex-basis of 0 (it distributes
  // the *entire* available width by flex ratio, then clamps any column that
  // falls under its own minWidth back to that minWidth and redistributes
  // among the rest). With columns that have different minWidths, that makes
  // the smallest-floor column soak up all the extra space alone until the
  // shared per-column share catches up to the next-smallest column's floor,
  // and so on — a "waterfilling" effect, not everyone growing together.
  // To make every column grow by the same amount as soon as the table is
  // wider than the sum of all minWidths, minWidth is used as the flex-basis
  // ourselves: each column's rendered width is computed as
  // `minWidth + (flex / totalFlex) * extraSpace`, using the grid's own
  // measured available width (so it matches what the native algorithm would
  // have used, scrollbar and all), and handed to the DataGrid as a plain
  // `width` — `flex` itself is stripped so the native algorithm never runs.
  // The mobile card view below never mounts the DataGrid at all, so the
  // apiRef-driven effects in this section have nothing to attach to — each
  // one bails out early when showCardView, rather than assuming
  // apiRef.current is safe to call against an ungrounded grid.
  const isMobile = useMediaQuery(MOBILE_BREAKPOINT);
  // Checkbox selection and a custom toolbar (e.g. Notifications' bulk
  // delete) are DataGrid-native features the card view doesn't replicate —
  // keep those callers on the desktop grid even at mobile widths, rather
  // than silently dropping that functionality.
  const requiresDesktopGrid = Boolean(options?.checkboxSelection) || Boolean(options?.slots?.toolbar);
  const showCardView = isMobile && !requiresDesktopGrid;

  const apiRef = useGridApiRef();
  const [availableWidth, setAvailableWidth] = React.useState(0);
  const updateAvailableWidth = React.useCallback(() => {
    setAvailableWidth(apiRef.current.getRootDimensions?.()?.viewportInnerSize.width ?? 0);
  }, [apiRef]);
  // `onResize` alone would leave columns pinned at minWidth for one extra
  // render (until the grid's first debounced resize event fires), so also
  // grab the dimensions as soon as they're available after mount.
  React.useEffect(() => {
    if (showCardView) return;
    updateAvailableWidth();
  }, [updateAvailableWidth, showCardView]);

  // `getRowHeight: 'auto'` measures each row from its actual content, so the
  // real total row height can land above or below ROW_HEIGHT_ESTIMATE below
  // (e.g. a cell that wraps to two lines). That mismatch is most visible with
  // few rows, where the static estimate — rather than the vh cap — decides
  // the container's height. Track the grid's own measured content height so
  // the container can correct itself once real rows have been laid out.
  const [measuredRowsHeight, setMeasuredRowsHeight] = React.useState<number | null>(null);
  React.useEffect(() => {
    if (showCardView) return undefined;
    return apiRef.current.subscribeEvent('virtualScrollerContentSizeChange', (params) => {
      setMeasuredRowsHeight(params.contentHeight);
    });
  }, [apiRef, showCardView]);

  // Column-level menus (sort/filter/hide) are dropped in favor of the single
  // search box + Filters button in the toolbar above, so sorting stays on
  // header click but the per-column "..." menu no longer shows.
  const totalFlex = columns.reduce((sum, column) => sum + (column.flex && column.flex > 0 ? column.flex : 0), 0);
  const totalMinWidth = columns.reduce((sum, column) => sum + (column.flex && column.flex > 0 ? (column.minWidth ?? 0) : (column.width ?? column.minWidth ?? 0)), 0);
  const extraSpace = Math.max(0, availableWidth - totalMinWidth);
  const columnsWithoutMenu = columns.map(({ flex, ...column }) => ({
    disableColumnMenu: true,
    ...column,
    ...(flex && flex > 0 && totalFlex > 0
      ? { width: (column.minWidth ?? 0) + (flex / totalFlex) * extraSpace }
      : {}),
  }));

  // The DataGrid needs an explicit pixel/vh/etc. height (unlike the old
  // plain-<table>-based mui-datatables, which just sized itself to its
  // rows). To get that same "shrink to content" behavior back while still
  // keeping the DataGrid's sticky header + internal scrollbar for tables
  // that do have enough rows to overflow, estimate the content height from
  // the row count and cap it with the page's own `height` at render time
  // via CSS min() — that avoids converting between the mismatched units
  // (vh, %, rem, px) each page passes for `height`.
  const pageSize = gridOptions.initialState?.pagination?.paginationModel?.pageSize ?? 10;
  const rowsShown = Math.min(data.length, pageSize);
  const rowsHeight =
    data.length === 0 ? EMPTY_STATE_HEIGHT : measuredRowsHeight ?? rowsShown * ROW_HEIGHT_ESTIMATE;
  // In @mui/x-data-grid v7 the toolbar renders whenever slots.toolbar is set.
  const estimatedToolbarHeight = gridOptions.slots?.toolbar ? TOOLBAR_HEIGHT : 0;
  const estimatedContentHeight =
    rowsHeight + estimatedToolbarHeight + COLUMN_HEADER_HEIGHT + FOOTER_HEIGHT;

  // Mobile card view: the grid's own search/pagination live inside the
  // DataGrid instance, which doesn't exist here, so both are reimplemented
  // minimally — same page size as the desktop default, same all-columns
  // substring search as GridToolbarQuickFilter's basic behavior.
  const [searchText, setSearchText] = React.useState('');
  const [page, setPage] = React.useState(0);
  React.useEffect(() => {
    setPage(0);
  }, [searchText, data]);

  // Mirror the desktop grid, whose search lives in the toolbar slot.
  const showSearch = Boolean(gridOptions.slots?.toolbar);
  const filteredData = React.useMemo(() => {
    // Split into space-separated terms and require each term to match
    // *some* column — not necessarily the same one — so a full-name search
    // like "Jane Doe" still matches a row with separate first_name/last_name
    // fields, mirroring GridToolbarQuickFilter's desktop behavior.
    const terms = searchText.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (terms.length === 0) return data;
    return data.filter((row) =>
      terms.every((term) =>
        columns.some((column) => {
          const value = (row as Record<string, unknown>)[column.field];
          return value != null && String(value).toLowerCase().includes(term);
        })
      )
    );
  }, [data, columns, searchText]);

  const totalRows = filteredData.length;
  const pageCount = Math.max(1, Math.ceil(totalRows / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const pagedData = filteredData.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
  const rangeStart = totalRows === 0 ? 0 : currentPage * pageSize + 1;
  const rangeEnd = Math.min(totalRows, currentPage * pageSize + pageSize);

  if (showCardView) {
    return (
      <ThemeProvider theme={customTheme}>
        <Box sx={{ width: '100%' }}>
          {showSearch && (
            <TextField
              fullWidth
              size="small"
              placeholder="Search…"
              value={searchText}
              onChange={(event) => setSearchText(event.target.value)}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" sx={{ color: 'var(--table-text)' }} />
                  </InputAdornment>
                ),
              }}
              sx={{
                mb: 1,
                backgroundColor: 'var(--table-toolbar)',
                '& .MuiInputBase-input': { color: 'var(--table-text)' },
              }}
            />
          )}
          {pagedData.length === 0 ? (
            <Box
              sx={{
                height: EMPTY_STATE_HEIGHT,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--table-text)',
              }}
            >
              <Typography>No rows</Typography>
            </Box>
          ) : (
            <Stack spacing={1.25}>
              {pagedData.map((row, index) => {
                const rowId = getRowId(row);
                return (
                  <Paper
                    key={rowId}
                    sx={{
                      p: 2,
                      borderRadius: '12px',
                      backgroundColor: index % 2 === 0 ? 'var(--table-odd-row)' : 'var(--light_grey_ADA)',
                      boxShadow: '0 0 0.3em var(--box-shadow)',
                    }}
                  >
                    <Stack spacing={0.75}>
                      {columns.map((column) => {
                        const content = renderCardValue(column, row, rowId);
                        // A renderCell can hand back an element with hidden
                        // set (e.g. the View/Edit/Delete buttons on a user's
                        // own row) — on the desktop grid that's just blank
                        // space in one of many cells, but as a standalone
                        // "Edit:" row with nothing beside it, it reads as
                        // broken rather than intentional. Drop the row
                        // entirely instead.
                        const isHidden =
                          React.isValidElement(content) &&
                          (content.props as { hidden?: boolean } | null)?.hidden === true;
                        if (isHidden) return null;
                        return (
                          <Box
                            key={column.field}
                            sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 1 }}
                          >
                            <Typography variant="body2" sx={{ fontWeight: 600, color: 'var(--table-text)' }}>
                              {column.headerName ?? column.field}
                            </Typography>
                            <Box sx={{ color: 'var(--table-text)', textAlign: 'right' }}>{content}</Box>
                          </Box>
                        );
                      })}
                    </Stack>
                  </Paper>
                );
              })}
            </Stack>
          )}
          {totalRows > 0 && (
            <Stack
              direction="row"
              alignItems="center"
              justifyContent="center"
              spacing={1}
              sx={{ mt: 1, color: 'var(--table-text)' }}
            >
              <Typography variant="body2">{`${rangeStart}–${rangeEnd} of ${totalRows}`}</Typography>
              <IconButton
                size="small"
                disabled={currentPage === 0}
                onClick={() => setPage((previousPage) => Math.max(0, previousPage - 1))}
                aria-label="Previous page"
              >
                <ChevronLeftIcon />
              </IconButton>
              <IconButton
                size="small"
                disabled={currentPage >= pageCount - 1}
                onClick={() => setPage((previousPage) => Math.min(pageCount - 1, previousPage + 1))}
                aria-label="Next page"
              >
                <ChevronRightIcon />
              </IconButton>
            </Stack>
          )}
        </Box>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider theme={customTheme}>
      <Box sx={{ height: `min(${estimatedContentHeight}px, ${height})`, width: '100%' }}>
        <DataGrid
          rows={data}
          columns={columnsWithoutMenu}
          getRowId={getRowId}
          {...gridOptions}
          apiRef={apiRef}
          onResize={updateAvailableWidth}
        />
      </Box>
    </ThemeProvider>
  );
};

export default CustomDataTable;
