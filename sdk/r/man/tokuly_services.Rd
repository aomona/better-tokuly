\name{tokuly_services}
\alias{tokuly_services}
\title{List every known service}
\description{
Lists the whole generated service surface with per-service RPC counts.
}
\usage{
tokuly_services()
}
\value{A data.frame with \code{service}, \code{domain}, \code{version},
\code{rpcs} and \code{streaming} columns.}
\seealso{\code{\link{tokuly_service_methods}}}
