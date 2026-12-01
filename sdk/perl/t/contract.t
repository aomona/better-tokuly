# Contract tests for the Tokuly Perl SDK.
#
# Spins up the pure-Perl mock server in t/lib (driven by
# sdk/contract/cases.json) and verifies the SDK wire behavior: request
# paths, Connect headers, bearer tokens, protoJSON lowerCamelCase,
# nested/enum/repeated/int64/bytes/timestamp/oneof round-trips, error
# preservation (status/code/message/details/reason/raw body), and
# server-streaming data/end/error frames.
use strict;
use warnings;

use FindBin;
use lib "$FindBin::Bin/lib";
use lib "$FindBin::Bin/../lib";

use Test::More;
use JSON::PP ();

BEGIN {
    my $gen = "$FindBin::Bin/../lib/Tokuly/Catalog.pm";
    unless ( -f $gen ) {
        die "generated $gen not found: run 'perl script/generate.pl' in sdk/perl first\n";
    }
}

use Tokuly::Client;
use Tokuly::Error;
use ContractMock;

my $SDK_ROOT = "$FindBin::Bin/../..";
my $doc      = ContractMock::load_cases("$SDK_ROOT/contract/cases.json");
my %case     = map { $_->{id} => $_ } @{ $doc->{cases} };

my $server = ContractMock::start( cases => $doc->{cases} );
END {
    if ( $server && !$server->{stopped} ) {
        $server->{stopped} = 1;
        kill 'TERM', $server->{pid};
        waitpid( $server->{pid}, 0 );
    }
}

my $client = Tokuly::Client->new(
    base_url        => $server->{url},
    access_token    => 'contract-token',
    client_platform => 'perl-sdk-test/0.1.0',
    timeout         => 10,
);

sub last_request_for {
    my ($path) = @_;
    my $log = ContractMock::read_log($server);
    my @hits = grep { $_->{path} eq $path } @{$log};
    return $hits[-1];
}

# --- 1. empty unary request, bearer token, Connect headers ---------------

{
    my $auth = $client->service('tokuly.identity.v1.AuthService');
    my $res  = $auth->get_auth_capabilities( {} );
    is_deeply( $res, { capabilities => { passkeysAvailable => JSON::PP::true } },
        'auth capabilities success body' );

    my $req = last_request_for('/tokuly.identity.v1.AuthService/GetAuthCapabilities');
    ok( $req, 'capabilities request recorded' );
    is( $req->{method}, 'POST', 'unary uses POST' );
    is( $req->{headers}{'content-type'}, 'application/json', 'unary content-type' );
    is( $req->{headers}{'connect-protocol-version'}, '1', 'protocol version header' );
    is( $req->{headers}{authorization}, 'Bearer contract-token', 'bearer token sent' );
    is_deeply( $req->{body}, {}, 'empty request body' );
}

# --- 2. nested message, enums, booleans -----------------------------------

{
    my $auth = $client->service('tokuly.identity.v1.AuthService');
    my $in   = $case{'sign-in-nested-scalars'}{request}{body};
    my $res  = $auth->sign_in($in);
    is( $res->{accessToken}, 'access-token', 'sign-in access token' );
    is( $res->{mfaRequired}, JSON::PP::false, 'sign-in mfa flag' );

    my $req = last_request_for('/tokuly.identity.v1.AuthService/SignIn');
    is_deeply( $req->{body}, $in, 'protoJSON lowerCamelCase preserved' );
    is( $req->{body}{client}{platform}, 'PLATFORM_ANDROID', 'nested enum preserved' );
}

# --- 3. Timestamp, repeated, enum, bool -----------------------------------

{
    my $in = $case{'update-space-well-known-types'}{request}{body};
    my $res = $client->call( 'tokuly.spaces.v1.SpaceService', 'update_space', $in );
    is_deeply( $res, {}, 'update-space empty response' );

    my $req = last_request_for('/tokuly.spaces.v1.SpaceService/UpdateSpace');
    is_deeply( $req->{body}, $in, 'timestamp/repeated/enum round-trip' );
}

# --- 4. int64 as string ----------------------------------------------------

{
    my $in = $case{'follow-prefs-int64'}{request}{body};
    my $res = $client->call( 'tokuly.social.v1.FollowService', 'UpdateFollowPrefs', $in );
    is_deeply( $res, {}, 'follow prefs empty response' );

    my $req = last_request_for('/tokuly.social.v1.FollowService/UpdateFollowPrefs');
    is( $req->{body}{muteSeconds}, '3600', 'int64 stays a JSON string' );
    is( $req->{body}{notifyLevel}, 'FOLLOW_NOTIFY_LEVEL_ALL', 'enum string preserved' );
}

# --- 5. bytes as base64 ----------------------------------------------------

{
    my $in = $case{'cut-out-subject-bytes'}{request}{body};
    my $res = $client->call( 'tokuly.stamp.v1.StampLibraryService', 'CutOutSubject', $in );
    is_deeply( $res, {}, 'cut-out-subject empty response' );

    my $req = last_request_for('/tokuly.stamp.v1.StampLibraryService/CutOutSubject');
    is( $req->{body}{image}, 'AQID', 'bytes stay base64' );
}

# --- 6. oneof (via camelCase alias spelling) -------------------------------

{
    my $svc = $client->service('tokuly.ask.v1.QuestionBoxService');
    my $in  = $case{'block-sender-oneof'}{request}{body};
    my $res = $svc->blockSender($in);
    is_deeply( $res, {}, 'block-sender empty response' );

    my $req = last_request_for('/tokuly.ask.v1.QuestionBoxService/BlockSender');
    is_deeply( $req->{body}, $in, 'oneof member serialized' );
}

# --- 7. Connect error preserves everything ----------------------------------

{
    my $err = do {
        local $@;
        eval { $client->call( 'tokuly.identity.v1.AuthService', 'CheckHandle', { handle => 'rate-limited' } ); };
        $@;
    };
    isa_ok( $err, 'Tokuly::Error', 'error is a Tokuly::Error' );
    is( $err->http_status, 429, 'error http status' );
    is( $err->code, 'resource_exhausted', 'error code' );
    is( $err->message, 'too many handle checks', 'error message' );
    is( $err->reason, 'RATE_LIMITED', 'x-tokuly-error reason' );
    is_deeply(
        $err->details,
        [ { type => 'google.protobuf.StringValue', value => 'RATE_LIMITED' } ],
        'error details'
    );
    ok( $err->is_code('resource_exhausted'), 'is_code helper' );
}

# --- 8. non-JSON gateway error ----------------------------------------------

{
    my $err = do {
        local $@;
        eval { $client->call( 'tokuly.identity.v1.AuthService', 'VerifyEmail', { token => 'gateway-error' } ); };
        $@;
    };
    isa_ok( $err, 'Tokuly::Error', 'gateway error is a Tokuly::Error' );
    is( $err->http_status, 502, 'gateway http status' );
    is( $err->raw_body, 'bad gateway', 'gateway raw body' );
    is( $err->code, undef, 'gateway error has no Connect code' );
}

# --- 9. server-streaming success --------------------------------------------

{
    my $geo = $client->service('tokuly.geo.v1.LocationService');
    my $msgs = $geo->watch_friend_locations( {} );
    is( ref $msgs, 'ARRAY', 'stream returns arrayref' );
    is( scalar @{$msgs}, 2, 'two streamed messages' );
    is_deeply(
        $msgs,
        [ { location => { userId => 'user-1' } }, { location => { userId => 'user-2' } } ],
        'streamed message bodies'
    );

    my $req = last_request_for('/tokuly.geo.v1.LocationService/WatchFriendLocations');
    is( $req->{headers}{'content-type'}, 'application/connect+json', 'stream content-type' );
    is( $req->{headers}{'connect-protocol-version'}, '1', 'stream protocol version' );
}

# --- 10. incremental streaming via on_message --------------------------------

{
    my @seen;
    my $msgs = $client->call_stream(
        'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {},
        on_message => sub { push @seen, $_[0]; },
    );
    is( scalar @seen, 2, 'on_message fired per frame' );
    is( $seen[0]{location}{userId}, 'user-1', 'first frame incremental' );
    is( scalar @{$msgs}, 2, 'collected messages still returned' );
}

# --- 11. server-streaming end-stream error -----------------------------------

{
    my $err = do {
        local $@;
        eval { $client->call_stream( 'tokuly.geo.v1.LocationService', 'WatchLiveShare', { token => 'expired-token' } ); };
        $@;
    };
    isa_ok( $err, 'Tokuly::Error', 'stream error is a Tokuly::Error' );
    is( $err->code, 'permission_denied', 'stream error code' );
    is( $err->message, 'location sharing is disabled', 'stream error message' );
}

# --- 12. client-side misuse ---------------------------------------------------

{
    my $err = do {
        local $@;
        eval { $client->call( 'tokuly.nope.v1.NopeService', 'Nope', {} ); };
        $@;
    };
    like( $err, qr/unknown service/, 'unknown service dies' );

    $err = do {
        local $@;
        eval { $client->call( 'tokuly.identity.v1.AuthService', 'Nope', {} ); };
        $@;
    };
    like( $err, qr/unknown method/, 'unknown method dies' );

    $err = do {
        local $@;
        eval { $client->call( 'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {} ); };
        $@;
    };
    like( $err, qr/call_stream/, 'unary call of streaming RPC dies' );

    $err = do {
        local $@;
        eval { $client->call_stream( 'tokuly.identity.v1.AuthService', 'SignIn', {} ); };
        $@;
    };
    like( $err, qr/call\(\)/, 'streaming call of unary RPC dies' );
}

# --- 13. token provider coderef -------------------------------------------------

{
    my $provided = Tokuly::Client->new(
        base_url     => $server->{url},
        access_token => sub { return 'provider-token'; },
    );
    $provided->call( 'tokuly.identity.v1.AuthService', 'GetAuthCapabilities', {} );
    my $req = last_request_for('/tokuly.identity.v1.AuthService/GetAuthCapabilities');
    is( $req->{headers}{authorization}, 'Bearer provider-token', 'token provider used' );
}

done_testing();
