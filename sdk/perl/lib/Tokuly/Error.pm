# Tokuly Perl SDK - Connect / transport error.
#
# Thrown (via die) for every failed RPC instead of returning an error body,
# so callers can branch on it with eval. Preserves everything the wire
# gives us: HTTP status, Connect code/message/details, response metadata
# (headers) including the machine-readable "x-tokuly-error" reason, and
# the raw body for non-JSON gateway errors.
package Tokuly::Error;

use strict;
use warnings;
use overload q("") => \&as_string, fallback => 1;

sub new {
    my ( $class, %args ) = @_;
    return bless {
        http_status => $args{http_status},
        code        => $args{code},          # e.g. 'resource_exhausted', undef for non-JSON errors
        message     => defined $args{message} ? $args{message} : '',
        details     => $args{details} // [], # arrayref of { type, value(base64), debug? }
        reason      => $args{reason},         # value of the x-tokuly-error header, if any
        headers     => $args{headers} // {},
        raw_body    => $args{raw_body},
        metadata    => $args{metadata} // {}, # end-stream metadata for streaming errors
    }, $class;
}

sub throw {
    my ( $class, %args ) = @_;
    die $class->new(%args);
}

sub http_status { return $_[0]->{http_status}; }
sub code        { return $_[0]->{code}; }
sub message     { return $_[0]->{message}; }
sub details     { return $_[0]->{details}; }
sub reason      { return $_[0]->{reason}; }
sub headers     { return $_[0]->{headers}; }
sub raw_body    { return $_[0]->{raw_body}; }
sub metadata    { return $_[0]->{metadata}; }

# True when the Connect error code equals $code (e.g. 'not_found').
sub is_code {
    my ( $self, $code ) = @_;
    return defined $self->{code} && $self->{code} eq $code;
}

sub as_string {
    my ($self) = @_;
    my $status = defined $self->{http_status} ? "HTTP $self->{http_status} " : '';
    my $code = defined $self->{code} ? "[$self->{code}] " : '[transport error] ';
    my $reason = defined $self->{reason} ? " (reason: $self->{reason})" : '';
    return "Tokuly::Error: ${status}${code}$self->{message}${reason}";
}

1;
