# Minimal Connect-protocol mock server for the Tokuly Perl SDK tests.
#
# Uses only Perl core modules (IO::Socket::INET, JSON::PP). It is driven
# by sdk/contract/cases.json: unary cases return the canned JSON body,
# error cases return the canned status/headers/error body, non-JSON cases
# return the raw gateway body, and streaming cases return real Connect
# envelope frames (1-byte flags + 4-byte big-endian length + payload)
# followed by an end-stream frame, exactly like a Connect server.
package ContractMock;

use strict;
use warnings;

use IO::Socket::INET ();
use JSON::PP         ();
use File::Temp       ();

my %REASONS = (
    200 => 'OK',
    400 => 'Bad Request',
    401 => 'Unauthorized',
    403 => 'Forbidden',
    404 => 'Not Found',
    429 => 'Too Many Requests',
    500 => 'Internal Server Error',
    502 => 'Bad Gateway',
);

sub load_cases {
    my ($path) = @_;
    open my $fh, '<:raw', $path or die "cannot open cases.json $path: $!";
    local $/;
    my $raw = <$fh>;
    close $fh;
    return JSON::PP->new->utf8->decode($raw);
}

# start(cases => $cases_arrayref) -> server handle.
# The server runs in a forked child; stop() terminates it and returns
# the recorded requests.
sub start {
    my (%args) = @_;
    my $cases = $args{cases} or die "cases required";

    my $dir = File::Temp::tempdir( CLEANUP => 1 );
    my $log = "$dir/requests.jsonl";

    pipe( my $reader, my $writer ) or die "pipe: $!";
    $writer->autoflush(1);

    $| = 1;    # flush TAP output before forking
    my $pid = fork();
    die "fork: $!" unless defined $pid;

    if ( $pid == 0 ) {
        close $reader;
        open STDOUT, '>', '/dev/null' or die "redirect stdout: $!";
        $SIG{TERM} = sub { exit 0 };
        $SIG{PIPE} = 'IGNORE';
        _serve( $cases, $log, $writer );
        exit 0;
    }
    close $writer;
    my $port = <$reader>;
    close $reader;
    die "mock server did not report a port" unless defined $port;
    chomp $port;

    return {
        pid => $pid,
        port => 0 + $port,
        url  => "http://127.0.0.1:$port",
        log  => $log,
    };
}

sub stop {
    my ($server) = @_;
    kill 'TERM', $server->{pid};
    waitpid( $server->{pid}, 0 );
    return read_log($server);
}

sub read_log {
    my ($server) = @_;
    open my $fh, '<:raw', $server->{log} or return [];
    my @out;
    my $json = JSON::PP->new->utf8;
    while ( my $line = <$fh> ) {
        chomp $line;
        next unless length $line;
        push @out, $json->decode($line);
    }
    close $fh;
    return \@out;
}

# ------------------------------------------------------------------ child

sub _serve {
    my ( $cases, $log, $writer ) = @_;
    my %by_path = map { $_->{request}{path} => $_ } @{$cases};

    my $sock = IO::Socket::INET->new(
        LocalAddr => '127.0.0.1',
        LocalPort => 0,
        Proto     => 'tcp',
        Listen    => 16,
        ReuseAddr => 1,
    ) or die "listen: $!";
    print {$writer} $sock->sockport . "\n";
    close $writer;

    open my $logfh, '>>:raw', $log or die "open log: $!";
    $logfh->autoflush(1);
    my $json = JSON::PP->new->utf8->canonical;

    while ( my $conn = $sock->accept ) {
        eval { _handle_one( $conn, \%by_path, $logfh, $json ); };
        close $conn;
    }
    return;
}

sub _handle_one {
    my ( $conn, $by_path, $logfh, $json ) = @_;
    $conn->autoflush(1);

    my $req_line = _read_line($conn);
    return unless defined $req_line;
    my ( $method, $path ) = split / /, $req_line;
    $path =~ s/\?.*$//;

    my %headers;
    while (1) {
        my $line = _read_line($conn);
        last unless defined $line && length $line;
        my ( $name, $value ) = split /:\s*/, $line, 2;
        $headers{ lc( $name // '' ) } = $value // '';
    }

    my $length = $headers{'content-length'} // 0;
    my $raw_body = '';
    if ( $length > 0 ) {
        my $left = $length;
        while ( $left > 0 ) {
            my $n = $conn->sysread( my $chunk, $left );
            last unless $n;
            $raw_body .= $chunk;
            $left -= $n;
        }
    }

    my $body;
    if ( length $raw_body ) {
        $body = eval { $json->decode($raw_body) };
        $body = { __raw__ => $raw_body } if $@;
    }
    else {
        $body = {};
    }

    print {$logfh} $json->encode(
        {
            method  => $method,
            path    => $path,
            headers => \%headers,
            body    => $body,
        }
    ) . "\n";

    my $case = $by_path->{$path};
    unless ($case) {
        return _send_json( $conn, 404, {}, { code => 'not_found', message => "no contract case for $path" } );
    }

    my $resp = $case->{response};
    if ( exists $resp->{stream} ) {
        return _send_stream( $conn, $resp );
    }
    if ( exists $resp->{bodyText} ) {
        return _send_raw( $conn, $resp->{status}, $resp->{headers} // {}, $resp->{bodyText} );
    }
    return _send_json( $conn, $resp->{status}, $resp->{headers} // {}, $resp->{body} // {} );
}

sub _read_line {
    my ($conn) = @_;
    my $line = '';
    while (1) {
        my $n = $conn->sysread( my $ch, 1 );
        return undef unless $n;
        last if $ch eq "\n";
        $line .= $ch unless $ch eq "\r";
        last if length($line) > 65536;
    }
    return $line;
}

sub _send_json {
    my ( $conn, $status, $headers, $data ) = @_;
    my $body = JSON::PP->new->utf8->encode($data);
    my %out = ( %{$headers}, 'content-type' => 'application/json' );
    _send_response( $conn, $status, \%out, $body );
    return;
}

sub _send_raw {
    my ( $conn, $status, $headers, $text ) = @_;
    _send_response( $conn, $status, $headers, $text );
    return;
}

sub _send_stream {
    my ( $conn, $resp ) = @_;
    my $stream = $resp->{stream};
    my $payload = '';
    for my $msg ( @{ $stream->{messages} // [] } ) {
        my $bytes = JSON::PP->new->utf8->encode($msg);
        $payload .= pack( 'C N', 0x00, length($bytes) ) . $bytes;
    }
    my $end = $stream->{end} // {};
    my $end_bytes = JSON::PP->new->utf8->encode($end);
    $payload .= pack( 'C N', 0x02, length($end_bytes) ) . $end_bytes;

    my %out = ( %{ $resp->{headers} // {} }, 'content-type' => 'application/connect+json' );
    _send_response( $conn, $resp->{status} // 200, \%out, $payload );
    return;
}

sub _send_response {
    my ( $conn, $status, $headers, $body ) = @_;
    my $reason = $REASONS{$status} // 'Status';
    my $head = "HTTP/1.1 $status $reason\r\n";
    my %seen;
    for my $name ( keys %{$headers} ) {
        $head .= "$name: $headers->{$name}\r\n";
        $seen{ lc $name } = 1;
    }
    $head .= "Content-Length: " . length($body) . "\r\n" unless $seen{'content-length'};
    $head .= "Connection: close\r\n";
    $head .= "\r\n";
    $conn->syswrite($head);
    $conn->syswrite($body) if length $body;
    return;
}

1;
