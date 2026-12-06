export type Id = string;
export type ISODate = string;

export type Conviction = 'low' | 'medium' | 'high';
export type Status = 'valid' | 'caution' | 'broken';
export type EventKind = 'earnings' | 'deadline' | 'other';
export type ScrapKind = 'fact' | 'claim';
export type TradeSide = 'buy' | 'sell';
export type TradeReasonKind = 'thesis' | 'price' | 'opinion' | 'emotion';

export type Position = {
  id: Id;
  ticker: string;
  name: string;
  quantity: number | null;
  averageCost: number | null;
  currentPrice: number | null;
  priceUpdatedAt: ISODate | null;
  conviction: Conviction;
  targetWeight: number | null;
  tolerance: number | null;
};

export type Thesis = {
  id: Id;
  positionId: Id;
  reason: string;
  breakConditions: string[];
  lastCheckedAt: ISODate;
  status: Status;
};

export type Assumption = {
  id: Id;
  thesisId: Id;
  content: string;
  stages: string[];
  currentStage: number;
  deadline: ISODate | null;
  status: Status;
};

export type EventCheck = {
  checkedAt: ISODate;
  result: Status;
  note: string;
};

export type Event = {
  id: Id;
  positionId: Id;
  assumptionId: Id | null;
  title: string;
  date: ISODate;
  kind: EventKind;
  check: EventCheck | null;
};

export type CheckItem = {
  id: Id;
  eventId: Id;
  assumptionId: Id | null;
  text: string;
  fromAi: boolean;
};

export type Scrap = {
  id: Id;
  positionIds: Id[];
  assumptionIds: Id[];
  url: string;
  title: string;
  summary: string;
  kind: ScrapKind;
  savedAt: ISODate;
};

export type Trade = {
  id: Id;
  positionId: Id;
  side: TradeSide;
  quantity: number;
  price: number;
  date: ISODate;
  reason: string;
  reasonKind: TradeReasonKind | null;
};
