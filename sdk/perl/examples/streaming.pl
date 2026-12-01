#!/usr/bin/env perl
# Server-streaming example for the Tokuly Perl SDK.
#
# Frames are decoded incrementally: on_message fires as each envelope
# arrives instead of waiting for the stream to finish. With no
# TOKULY_BASE_URL set, a local contract mock is used (no credentials needed).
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
    base_url     => $base_url,
    access_token => $ENV{TOKULY_ACCESS_TOKEN} // 'contract-token',
    timeout      => 30,
);

my $geo = $client->service('tokuly.geo.v1.LocationService');

# Incremental: handle each message as it arrives.
my $messages = $geo->watch_friend_locations(
    {},
    on_message => sub {
        my ($msg) = @_;
        print "live update for user: $msg->{location}{userId}\n";
    },
);
print 'received ', scalar @{$messages}, " messages total\n";

# Buffered iterator view over the same stream.
my $it = $client->call_stream_iter(
    'tokuly.geo.v1.LocationService', 'WatchFriendLocations', {} );
while ( my $msg = $it->next ) {
    print "replay for user: $msg->{location}{userId}\n";
}

# Stream-level errors arrive as Tokuly::Error from the end-stream frame.
eval {
    $client->call_stream(
        'tokuly.geo.v1.LocationService', 'WatchLiveShare',
        { token => 'expired-token' } );
};
if ( my $err = $@ ) {
    die $err unless ref $err && $err->isa('Tokuly::Error');
    print "stream ended with error: ", $err->code, ' / ', $err->message, "\n";
}

if ($mock) { $mock->{stopped} = 1; ContractMock::stop($mock); }
print "done\n";
