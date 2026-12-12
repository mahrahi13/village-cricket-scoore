import { Match, RouteView, Team, Tournament } from '../types/vcl';
import { LiveScoreStateDoc } from './firestoreService';

export interface PageSeoMetadata {
  title: string;
  description: string;
  canonicalPath: string;
  structuredData: Record<string, unknown>;
}

export function buildPageSeoMetadata(params: {
  route: RouteView;
  match?: Match;
  tournament?: Tournament;
  teamA?: Team;
  teamB?: Team;
  scoreState?: LiveScoreStateDoc;
}): PageSeoMetadata {
  const { route, match, tournament, teamA, teamB, scoreState } = params;

  if (route === 'tournament' && tournament) {
    const title = `${tournament.name} Standings, NRR & Stats | VCL`;
    const description = `${tournament.name} (${tournament.shortCode}) points table, official ICC Net Run Rate, fixtures, team statistics, and player leaderboards in ${tournament.district}.`;
    return {
      title: title.slice(0, 110),
      description: description.slice(0, 160),
      canonicalPath: `/tournament/${encodeURIComponent(tournament.id)}`,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'SportsEvent',
        name: tournament.name,
        sport: 'Cricket',
        description: description.slice(0, 160),
        location: {
          '@type': 'Place',
          name: `${tournament.venue}, ${tournament.district}`,
        },
      },
    };
  }

  if (route === 'liveHub') {
    const title = 'Live Cricket Scores & Match Center | Village Cricket Live';
    const description =
      'Watch real-time ball-by-ball cricket scores, live match centers, fixtures, and full scorecards across local Bangladesh tournaments.';
    return {
      title,
      description,
      canonicalPath: '/live',
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'CollectionPage',
        name: 'Village Cricket Live Match Center',
        description,
      },
    };
  }

  if ((route === 'live' || route === 'scorecard') && match) {
    const teamALabel = teamA?.shortCode ?? teamA?.name ?? 'Team A';
    const teamBLabel = teamB?.shortCode ?? teamB?.name ?? 'Team B';
    const scorePart = scoreState
      ? `${scoreState.runs}/${scoreState.wickets} (${scoreState.oversDisplay} ov)`
      : match.scoreRuns !== undefined
        ? `${match.scoreRuns}/${match.scoreWickets ?? 0} (${match.oversBowled ?? '0.0'} ov)`
        : match.status;

    const pageKind = route === 'scorecard' ? 'Full Scorecard' : 'Live Score';
    const title = `${teamALabel} vs ${teamBLabel} ${pageKind} · ${scorePart} | VCL`;
    const tourneyName = tournament?.name ?? 'Village Cricket Live';
    const description = `${teamA?.name ?? teamALabel} vs ${teamB?.name ?? teamBLabel} (${match.matchNumber}) at ${match.venue} — ${scorePart}. Follow live batting, bowling, fall of wickets & commentary on ${tourneyName}.`;
    const canonicalPath =
      route === 'scorecard'
        ? `/scorecard/${encodeURIComponent(match.id)}`
        : `/live/${encodeURIComponent(match.id)}`;

    return {
      title: title.slice(0, 110),
      description: description.slice(0, 160),
      canonicalPath,
      structuredData: {
        '@context': 'https://schema.org',
        '@type': 'SportsEvent',
        name: `${teamA?.name ?? teamALabel} vs ${teamB?.name ?? teamBLabel} — ${match.matchNumber}`,
        sport: 'Cricket',
        description: description.slice(0, 160),
        location: {
          '@type': 'Place',
          name: match.venue,
        },
        competitor: [
          { '@type': 'SportsTeam', name: teamA?.name ?? teamALabel },
          { '@type': 'SportsTeam', name: teamB?.name ?? teamBLabel },
        ],
      },
    };
  }

  const defaultTitle = 'Village Cricket Live — Live Cricket Scores & Broadcasts';
  const defaultDesc =
    'Live cricket scoring, full match scorecards, tournament standings, and OBS broadcasting platform across Bangladesh.';
  return {
    title: defaultTitle,
    description: defaultDesc,
    canonicalPath: '/',
    structuredData: {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Village Cricket Live',
      applicationCategory: 'SportsApplication',
      operatingSystem: 'All',
      description: defaultDesc,
    },
  };
}

function upsertMetaTag(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonicalLink(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

function upsertStructuredData(payload: Record<string, unknown>): void {
  const scriptId = 'vcl-structured-data';
  let el = document.head.querySelector<HTMLScriptElement>(`script#${scriptId}`);
  if (!el) {
    el = document.createElement('script');
    el.id = scriptId;
    el.type = 'application/ld+json';
    document.head.appendChild(el);
  }
  el.textContent = JSON.stringify(payload);
}

export function applyDocumentSeoMetadata(meta: PageSeoMetadata): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;
  document.title = meta.title;
  const fullUrl = `${window.location.origin}${meta.canonicalPath}`;

  upsertMetaTag('name', 'description', meta.description);
  upsertMetaTag('property', 'og:title', meta.title);
  upsertMetaTag('property', 'og:description', meta.description);
  upsertMetaTag('property', 'og:url', fullUrl);
  upsertMetaTag('name', 'twitter:title', meta.title);
  upsertMetaTag('name', 'twitter:description', meta.description);
  upsertCanonicalLink(fullUrl);
  upsertStructuredData(meta.structuredData);
}
