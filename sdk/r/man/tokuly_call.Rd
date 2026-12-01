\name{tokuly_call}
\alias{tokuly_call}
\title{Call any Tokuly RPC by service and method name}
\description{
Validates \code{body} against the descriptor metadata, sends a Connect JSON
unary request and returns the decoded response as a named list. Failures
signal a \code{\link{tokuly_error}} condition preserving status, code,
message, details, headers and the \code{x-tokuly-error} reason.
}
\usage{
tokuly_call(client, service, method, body = list())
}
\arguments{
\item{client}{A \code{\link{tokuly_client}} object.}
\item{service}{Fully-qualified service name.}
\item{method}{RPC method name (PascalCase, e.g. \code{"SignIn"}).}
\item{body}{Named list request body (snake_case or lowerCamelCase keys).}
}
\value{Named list response body.}
\seealso{\code{\link{tokuly_call_stream}}, \code{\link{tokuly_error}}}
