\name{tokuly_error}
\alias{tokuly_error}
\alias{is_tokuly_error}
\alias{tokuly_status}
\alias{tokuly_code}
\alias{tokuly_reason}
\alias{tokuly_details}
\alias{tokuly_headers}
\alias{tokuly_raw_body}
\title{Tokuly error conditions}
\description{
Every failed RPC signals a \code{tokuly_error} condition (an S3 class layered
on top of \code{error}) preserving the HTTP status, the Connect error
\code{code}/\code{message}, the \code{details} list, response metadata
(\code{headers}), the machine-readable \code{x-tokuly-error} reason and, for
non-JSON bodies, the raw text.
}
\usage{
tokuly_error(message = "unknown error", status = NA_integer_,
  code = "unknown", reason = NULL, details = list(), headers = list(),
  raw_body = NULL)
is_tokuly_error(x)
tokuly_status(e)
tokuly_code(e)
tokuly_reason(e)
tokuly_details(e)
tokuly_headers(e)
tokuly_raw_body(e)
}
\arguments{
\item{message}{Human readable message (usually the Connect \code{message}).}
\item{status}{HTTP status code.}
\item{code}{Connect error code such as \code{"resource_exhausted"}.}
\item{reason}{Machine-readable reason from the \code{x-tokuly-error} header.}
\item{details}{Decoded Connect \code{details} list.}
\item{headers}{Response headers as a named list (names lowercased).}
\item{raw_body}{Raw response text for non-JSON error bodies.}
\item{x, e}{Object to test / condition to inspect.}
}
\value{\code{is_tokuly_error} returns \code{TRUE} for \code{tokuly_error}
conditions; the accessors return the stored fields.}
