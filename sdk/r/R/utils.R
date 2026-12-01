## Internal helpers shared by the Tokuly R SDK.

.tokuly_env <- new.env(parent = emptyenv())

.tokuly_trim_slashes <- function(x) {
  sub("/+$", "", x)
}

## Lowercase header table helpers: HTTP header names are case-insensitive.
.tokuly_lower_names <- function(x) {
  if (is.null(x)) {
    return(list())
  }
  if (length(x) == 0L) {
    return(list())
  }
  nms <- names(x)
  if (is.null(nms)) {
    return(list())
  }
  names(x) <- tolower(nms)
  as.list(x)
}

.tokuly_get_header <- function(headers, name) {
  if (is.null(headers) || length(headers) == 0L) {
    return(NULL)
  }
  nms <- tolower(names(headers))
  hit <- which(nms == tolower(name))
  if (length(hit) == 0L) {
    return(NULL)
  }
  headers[[hit[[1L]]]]
}

## Convert CamelCase / lowerCamelCase to snake_case for R member names.
.tokuly_snake <- function(name) {
  x <- gsub("([a-z0-9])([A-Z])", "\\1_\\2", name, perl = TRUE)
  x <- gsub("([A-Z]+)([A-Z][a-z])", "\\1_\\2", x, perl = TRUE)
  tolower(x)
}

## Is `x` a JSON object equivalent (a named list, possibly empty)?
.tokuly_is_object <- function(x) {
  is.list(x) && (length(x) == 0L || !is.null(names(x)))
}

## Format an integer-valued number without scientific notation.
.tokuly_int_to_string <- function(x) {
  format(x, scientific = FALSE, trim = TRUE, digits = 22L)
}

## Convert POSIXct/POSIXlt/Date/RFC3339 input to an RFC3339 UTC string.
.tokuly_to_timestamp <- function(x, what) {
  if (inherits(x, "POSIXct")) {
    t <- as.POSIXct(x, tz = "UTC")
    ms <- round((as.numeric(t) %% 1) * 1e9)
    base <- format(t, "%Y-%m-%dT%H:%M:%S", tz = "UTC")
    if (ms == 0) {
      return(paste0(base, "Z"))
    }
    frac <- sprintf("%09d", ms)
    frac <- sub("0+$", "", frac)
    return(paste0(base, ".", frac, "Z"))
  }
  if (inherits(x, "POSIXlt")) {
    return(.tokuly_to_timestamp(as.POSIXct(x, tz = "UTC"), what))
  }
  if (inherits(x, "Date")) {
    return(paste0(format(x, "%Y-%m-%d"), "T00:00:00Z"))
  }
  if (is.character(x) && length(x) == 1L && !is.na(x)) {
    ok <- grepl(
      "^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(\\.[0-9]+)?(Z|[+-][0-9]{2}:[0-9]{2})$",
      x, perl = TRUE
    )
    if (!ok) {
      stop(sprintf(
        "invalid RFC3339 timestamp for %s: %s", what, x), call. = FALSE)
    }
    return(x)
  }
  stop(sprintf(
    "invalid Timestamp value for %s: expected POSIXct or RFC3339 string",
    what), call. = FALSE)
}

.tokuly_is_base64 <- function(x) {
  is.character(x) && length(x) == 1L && !is.na(x) &&
    grepl("^[A-Za-z0-9+/]*={0,2}$", x, perl = TRUE) &&
    (nchar(x) %% 4L == 0L)
}
