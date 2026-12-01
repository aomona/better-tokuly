#!/usr/bin/env perl
# Minimal Tokuly Perl SDK example (unary RPCs).
#
# Against a real backend:
#   TOKULY_BASE_URL=https://api.tokuly.example TOKULY_ACCESS_TOKEN=... perl examples/basic.pl
#
# With no environment set, it runs against the bundled contract mock
# (the same cases.json vectors the test suite uses), so it works with
# no credentials and no network.
use strict;
use warnings;

use FindBin;
use lib "$FindBin::Bin/../lib";
use lib "$FindBin::Bin/../t/lib";

use Tokuly::Client;
use Tokuly::Error;
use ContractMock;

my $base_url = $ENV{TOKULY_BASE_URL};
my $mock;
if ( !$base_url ) {
    my $doc = ContractMock::load_cases("$FindBin::Bin/../../contract/cases.json");
    $mock = ContractMock::start( cases => $doc->{cases} );
    $base_url = $mock->{url};
    print "no TOKULY_BASE_URL set; using local contract mock at $base_url\n";
}
END {
    if ( $mock && !$mock->{stopped} ) {
        $mock->{stopped} = 1;
        kill 'TERM', $mock->{pid};
        waitpid( $mock->{pid}, 0 );
    }
}

my $client = Tokuly::Client->new(
    base_url        => $base_url,
    access_token    => $ENV{TOKULY_ACCESS_TOKEN} // 'contract-token',
    client_platform => 'perl-example/0.1.0',
    timeout         => 10,
);

# Service-scoped client with one method per RPC (snake_case).
my $auth = $client->service('tokuly.identity.v1.AuthService');

my $caps = $auth->get_auth_capabilities( {} );
print "passkeys available: ", ( $caps->{capabilities}{passkeysAvailable} ? 'yes' : 'no' ), "\n";

my $session = $auth->sign_in(
    {
        identifier => 'alice',
        password   => 'secret',
        client     => { platform => 'PLATFORM_ANDROID', deviceName => 'Pixel 10' },
    }
);
print "signed in, access token: $session->{accessToken}\n";

# Errors arrive as Tokuly::Error exceptions with status/code/message/details.
eval { $auth->check_handle( { handle => 'rate-limited' } ); };
if ( my $err = $@ ) {
    die $err unless ref $err && $err->isa('Tokuly::Error');
    print "expected error: ", $err->code, ' / ', $err->message,
      ' (reason: ', ( $err->reason // '-' ), ")\n";
}

if ($mock) { $mock->{stopped} = 1; ContractMock::stop($mock); }
print "done\n";
