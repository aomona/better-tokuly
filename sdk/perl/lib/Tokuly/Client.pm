# Tokuly Perl SDK client (Tier 2: generated dynamic SDK).
#
# Speaks the Connect protocol over HTTP using only Perl core modules
# (HTTP::Tiny for transport, JSON::PP for protoJSON). protoJSON field
# names (lowerCamelCase), int64-as-string, bytes-as-base64, enums,
# timestamps and oneofs pass through untouched; the server remains the
# authority on message shape. Optional strict request validation against
# the protobuf-derived IR is available via the "validate" flag.
#
# Unary RPCs are plain Connect POSTs (application/json). Server-streaming
# RPCs use application/connect+json and decode the Connect envelope
# stream incrementally: each data frame is delivered to "on_message" as
# soon as its bytes arrive instead of buffering the whole stream first.
package Tokuly::Client;

use strict;
use warnings;

use HTTP::Tiny ();
use JSON::PP   ();
use Tokuly::Catalog ();
use Tokuly::Error ();
use Tokuly::Service ();
use Tokuly::Stream ();
use Tokuly::Validation ();

our $VERSION = '0.1.0';

my $CONTENT_UNARY  = 'application/json';
my $CONTENT_STREAM = 'application/connect+json';
my $PROTOCOL_VERSION_HEADER = 'Connect-Protocol-Version';
my $TIMEOUT_HEADER          = 'Connect-Timeout-Ms';
my $CLIENT_HEADER           = 'X-Tokuly-Client';
my $ERROR_REASON_HEADER     = 'x-tokuly-error';    # HTTP::Tiny lowercases response header names

sub new {
    my ( $class, %args ) = @_;
    die "base_url is required" unless $args{base_url};
    my $base_url = $args{base_url};
    $base_url =~ s{/+$}{};

    my $timeout = exists $args{timeout} ? $args{timeout} : 10;

    my $self = bless {
        base_url        => $base_url,
        access_token    => $args{access_token},      # string or coderef
        timeout         => $timeout,
        client_platform => $args{client_platform},
        extra_headers   => $args{headers} // {},
        validate        => $args{validate} ? 1 : 0,
        json            => JSON::PP->new->utf8->allow_nonref,
        http            => $args{http} // HTTP::Tiny->new( timeout => $timeout, agent => "tokuly-perl/$VERSION" ),
    }, $class;
    return $self;
}

sub base_url { return $_[0]->{base_url}; }

# Generic unary escape hatch: call any RPC by service + method name.
# $method accepts PascalCase, camelCase or snake_case.
sub call {
    my ( $self, $service, $method, $request, %opts ) = @_;
    my ( $info, $canonical ) = $self->_resolve( $service, $method, 'unary' );
    $request = {} unless defined $request;
    $self->_validate_request( $info->{request}, $request ) if $self->{validate};

    my $res = $self->_post(
        $info->{path},
        $CONTENT_UNARY,
        $request,
        streaming => 0,
        %opts,
    );
    return $self->_decode_unary_success( $info, $res );
}

# Generic server-streaming call. Decodes envelopes incrementally; each
# message is passed to $opts{on_message} as it arrives. Returns an
# arrayref of all message hashrefs (a list in list context).
sub call_stream {
    my ( $self, $service, $method, $request, %opts ) = @_;
    my ( $info, $canonical ) = $self->_resolve( $service, $method, 'server_streaming' );
    $request = {} unless defined $request;
    $self->_validate_request( $info->{request}, $request ) if $self->{validate};

    my $res = $self->_post(
        $info->{path},
        $CONTENT_STREAM,
        $request,
        streaming => 1,
        %opts,
    );
    return $self->_decode_stream_success( $info, $res, \%opts );
}

# Buffered iterator view over a server-streaming call.
sub call_stream_iter {
    my ( $self, $service, $method, $request, %opts ) = @_;
    my @messages = $self->call_stream( $service, $method, $request, %opts );
    return Tokuly::Stream->new( \@messages );
}

# Service-scoped client, e.g. $client->service('tokuly.identity.v1.AuthService').
sub service {
    my ( $self, $name ) = @_;
    my $class = Tokuly::Catalog::service_class($name);
    die "unknown service '$name'\n" unless defined $class;
    my $path = $class;
    $path =~ s{::}{/}g;
    $path .= '.pm';
    require $path;
    return $class->new($self);
}

# ---------------------------------------------------------------- internals

sub _resolve {
    my ( $self, $service, $method, $want ) = @_;
    my $sinfo = Tokuly::Catalog::service_info($service);
    die "unknown service '$service'\n" unless $sinfo;
    my $canonical = Tokuly::Catalog::normalize_method( $service, $method );
    die "unknown method '$method' for service '$service'\n" unless defined $canonical;
    my $info = $sinfo->{methods}{$canonical};
    if ( $want eq 'unary' && $info->{kind} ne 'unary' ) {
        die "'$canonical' is a streaming RPC; use call_stream()\n";
    }
    if ( $want eq 'server_streaming' && $info->{kind} eq 'unary' ) {
        die "'$canonical' is a unary RPC; use call()\n";
    }
    return ( $info, $canonical );
}

sub _validate_request {
    my ( $self, $type, $request ) = @_;
    Tokuly::Validation::assert_valid( $type, $request );
    return;
}

sub _access_token {
    my ($self) = @_;
    my $token = $self->{access_token};
    return undef unless defined $token;
    if ( ref $token eq 'CODE' ) {
        $token = $token->();
        return undef unless defined $token && length $token;
    }
    return $token;
}

sub _post {
    my ( $self, $path, $content_type, $request, %opts ) = @_;
    my $url = $self->{base_url} . $path;

    my %headers = (
        'Content-Type'            => $content_type,
        'Accept'                  => $content_type,
        $PROTOCOL_VERSION_HEADER  => '1',
        %{ $self->{extra_headers} },
    );
    if ( my $token = $self->_access_token ) {
        $headers{Authorization} = "Bearer $token";
    }
    if ( defined $self->{client_platform} ) {
        $headers{$CLIENT_HEADER} = $self->{client_platform};
    }
    if ( defined $self->{timeout} ) {
        $headers{$TIMEOUT_HEADER} = int( $self->{timeout} * 1000 );
    }

    my $body = $self->{json}->encode($request);

    my $streaming = $opts{streaming};
    my $raw_body  = '';
    my %req_opts  = (
        headers => \%headers,
        content => $body,
    );

    my ( $on_message, $cb_error, $feed_error );
    my $frames = [];
    if ($streaming) {
        $on_message = $opts{on_message};
        my $buf = '';
        my $feed;
        $feed = sub {
            my ($chunk) = @_;
            $raw_body .= $chunk;
            $buf .= defined $chunk ? $chunk : '';
            while ( length($buf) >= 5 ) {
                my ( $flags, $len ) = unpack( 'C N', $buf );
                last if length($buf) < 5 + $len;
                my $payload = substr( $buf, 5, $len );
                substr( $buf, 0, 5 + $len, '' );
                my $msg;
                my $ok = eval {
                    if ( $flags & 0x02 ) {
                        $msg = { __end_stream__ => $self->{json}->decode($payload) };
                    }
                    elsif ( $flags & 0x01 ) {
                        die "compressed envelopes are not supported\n";
                    }
                    else {
                        $msg = $self->{json}->decode($payload);
                    }
                    1;
                };
                if ( !$ok ) {
                    $feed_error = $@ || 'envelope decode failed';
                    return;
                }
                if ( exists $msg->{__end_stream__} ) {
                    push @{$frames}, $msg;
                }
                else {
                    push @{$frames}, $msg;
                    if ($on_message) {
                        my $ok_cb = eval { $on_message->($msg); 1 };
                        if ( !$ok_cb ) {
                            $cb_error = $@ || 'on_message died';
                        }
                    }
                }
            }
            return;
        };
        $req_opts{data_callback} = $feed;
        $req_opts{_frames}       = $frames;
    }

    my $res = $self->{http}->request( 'POST', $url, \%req_opts );

    if ($streaming) {
        $res->{_frames}      = $req_opts{_frames} // [];
        $res->{_feed_error}  = $feed_error;
        $res->{_cb_error}    = $cb_error;
        $res->{_stream_body} = $raw_body;
    }
    return $res;
}

sub _response_headers {
    my ( $self, $res ) = @_;
    return $res->{headers} // {};
}

sub _header_first {
    my ( $self, $headers, $name ) = @_;
    my $v = $headers->{ lc $name } // $headers->{$name};
    return undef unless defined $v;
    return ref $v eq 'ARRAY' ? $v->[0] : $v;
}

sub _decode_unary_success {
    my ( $self, $info, $res ) = @_;
    my $status  = $res->{status};
    my $headers = $self->_response_headers($res);
    if ( $status =~ /^2/ ) {
        my $content = $res->{content};
        $content = '' unless defined $content;
        if ( $content eq '' ) {
            return {};
        }
        my $data = eval { $self->{json}->decode($content) };
        if ( !$data || ref $data ne 'HASH' ) {
            Tokuly::Error->throw(
                http_status => $status,
                code        => undef,
                message     => "protocol error: expected JSON object response for $info->{path}",
                headers     => $headers,
                raw_body    => $content,
            );
        }
        return $data;
    }
    $self->_throw_wire_error( $status, $headers, $res->{content} );
}

sub _decode_stream_success {
    my ( $self, $info, $res, $opts ) = @_;
    my $status  = $res->{status};
    my $headers = $self->_response_headers($res);

    if ( $status !~ /^2/ ) {
        $self->_throw_wire_error( $status, $headers, $res->{_stream_body} );
    }
    if ( $res->{_cb_error} ) {
        my $err = $res->{_cb_error};
        $err .= "\n" unless $err =~ /\n$/;
        die $err;
    }
    if ( $res->{_feed_error} ) {
        my $err = "protocol error: invalid Connect envelope stream for $info->{path}: $res->{_feed_error}";
        Tokuly::Error->throw(
            http_status => $status,
            code        => undef,
            message     => $err,
            headers     => $headers,
        );
    }

    my @messages;
    my ( $end_meta, $end_error );
    for my $frame ( @{ $res->{_frames} } ) {
        if ( ref $frame eq 'HASH' && exists $frame->{__end_stream__} ) {
            my $end = $frame->{__end_stream__} // {};
            $end_meta  = $end->{metadata} // {};
            $end_error = $end->{error};
        }
        else {
            push @messages, $frame;
        }
    }
    unless ( defined $end_meta || defined $end_error ) {
        Tokuly::Error->throw(
            http_status => $status,
            code        => undef,
            message     => "protocol error: missing Connect end-stream frame for $info->{path}",
            headers     => $headers,
        );
    }
    if ( defined $end_error ) {
        $self->_throw_end_stream_error( $status, $headers, $end_meta // {}, $end_error );
    }
    return wantarray ? @messages : \@messages;
}

# HTTP-level (or gateway) error shared by unary and streaming calls.
sub _throw_wire_error {
    my ( $self, $status, $headers, $raw ) = @_;
    $raw = '' unless defined $raw;
    my $reason = $self->_header_first( $headers, $ERROR_REASON_HEADER );

    my $trimmed = $raw;
    $trimmed =~ s/^\s+//;
    $trimmed =~ s/\s+$//;
    if ( $trimmed =~ /^[\{\[]/ ) {
        my $data = eval { $self->{json}->decode($raw) };
        if ( $data && ref $data eq 'HASH' ) {
            Tokuly::Error->throw(
                http_status => $status,
                code        => $data->{code},
                message     => defined $data->{message} ? $data->{message} : '',
                details     => ref $data->{details} eq 'ARRAY' ? $data->{details} : [],
                reason      => $reason,
                headers     => $headers,
                raw_body    => $raw,
            );
        }
    }
    if ( $status == 599 ) {
        Tokuly::Error->throw(
            http_status => $status,
            code        => undef,
            message     => "transport error: $raw",
            headers     => $headers,
            raw_body    => $raw,
        );
    }
    Tokuly::Error->throw(
        http_status => $status,
        code        => undef,
        message     => "non-JSON error response (HTTP $status)",
        reason      => $reason,
        headers     => $headers,
        raw_body    => $raw,
    );
}

# Structured error carried by a Connect end-stream frame.
sub _throw_end_stream_error {
    my ( $self, $status, $headers, $meta, $error ) = @_;
    $error = {} unless ref $error eq 'HASH';
    my %merged = ( %{$headers} );
    my $reason;
    if ( ref $meta eq 'HASH' ) {
        for my $name ( keys %{$meta} ) {
            my $vals = $meta->{$name};
            $vals = [$vals] unless ref $vals eq 'ARRAY';
            $merged{ lc $name } = $vals->[0] if @{$vals};
            $reason = $vals->[0] if lc $name eq $ERROR_REASON_HEADER && @{$vals};
        }
    }
    $reason = $self->_header_first( $headers, $ERROR_REASON_HEADER ) unless defined $reason;
    Tokuly::Error->throw(
        http_status => $status,
        code        => $error->{code},
        message     => defined $error->{message} ? $error->{message} : '',
        details     => ref $error->{details} eq 'ARRAY' ? $error->{details} : [],
        reason      => $reason,
        headers     => \%merged,
        metadata    => ref $meta eq 'HASH' ? $meta : {},
    );
}

1;
