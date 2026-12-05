"""Explicit scoring policy; source ambiguity documented in docs."""
BOWLER_DISMISSALS = {'bowled','caught','caught and bowled','lbw','stumped','hit wicket'}
DISMISSALS = BOWLER_DISMISSALS | {'run out','obstructing the field','retired out','hit the ball twice','timed out','retired hurt'}
EXTRAS = {'','wides','noballs','byes','legbyes','penalty'}

def flags(batter_runs, extra_runs, extras, wicket, kind):
    if extras not in EXTRAS or (wicket and kind not in DISMISSALS) or (not wicket and kind is not None):
        raise ValueError('Unknown/inconsistent scoring event')
    if min(batter_runs,extra_runs)<0 or (extras and not extra_runs) or (not extras and extra_runs):
        raise ValueError('Invalid extras')
    return (int(extras not in {'wides','noballs'}), int(extras != 'wides'), batter_runs + (extra_runs if extras in {'wides','noballs'} else 0), int(wicket and kind in BOWLER_DISMISSALS), int(wicket and kind != 'retired hurt'))

def overs(balls):
    return f'{balls//6}.{balls%6}'

def parse_overs(value):
    if value is None: return None
    whole, _, part = value.partition('.')
    if part and (len(part)!=1 or not 0<=int(part)<6): raise ValueError(value)
    return int(whole)*6+int(part or 0)
