\name{tokuly_call_stream}
\alias{tokuly_call_stream}
\title{Call a server-streaming Tokuly RPC}
\description{
Frames are decoded incrementally; \code{on_message} (when given) is invoked
per message as it arrives. The collected messages are also returned. A
terminal Connect error frame signals a \code{\link{tokuly_error}} condition.
}
\usage{
tokuly_call_stream(client, service, method, body = list(),
  on_message = NULL)
}
\arguments{
\item{client}{A \code{\link{tokuly_client}} object.}
\item{service}{Fully-qualified service name.}
\item{method}{RPC method name.}
\item{body}{Named list request body.}
\item{on_message}{Optional \code{function(message)} callback per frame.}
}
\value{List of decoded message frames.}
\seealso{\code{\link{tokuly_call}}}
