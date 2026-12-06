import { create } from 'zustand';

import { today } from '@/lib/date';
import * as sample from '@/mock/data';
import type {
  Assumption,
  CheckItem,
  Conviction,
  Event,
  Id,
  Position,
  Scrap,
  Status,
  Thesis,
  Trade,
} from '@/types';

type PortfolioData = {
  positions: Position[];
  theses: Thesis[];
  assumptions: Assumption[];
  events: Event[];
  scraps: Scrap[];
  trades: Trade[];
  dismissedSuggestionIds: Id[];
  checkItems: CheckItem[];
};

export type NewCheckItem = Omit<CheckItem, 'id'>;
export type NewAssumption = Omit<Assumption, 'id' | 'thesisId'>;
export type NewScrap = Omit<Scrap, 'id' | 'savedAt'>;
export type NewTrade = Omit<Trade, 'id' | 'date'>;

export type NewEvent = Omit<Event, 'id' | 'check'>;

export type NewPosition = {
  ticker: string;
  name: string;
  reason: string;
  assumption: string;
  quantity: number | null;
  averageCost: number | null;
  currentPrice: number | null;
  targetWeight: number | null;
  tolerance: number | null;
  conviction: Conviction;
  breakConditions: string[];
};

type PortfolioActions = {
  addPosition: (input: NewPosition) => void;
  addEvent: (input: NewEvent) => void;
  dismissSuggestion: (id: Id) => void;
  addCheckItem: (input: NewCheckItem) => void;
  removeCheckItem: (id: Id) => void;
  addScrap: (input: NewScrap) => void;
  addTrade: (input: NewTrade) => void;
  checkEvent: (id: Id, result: Status, note: string) => void;
  checkThesis: (positionId: Id) => void;
  updatePosition: (id: Id, patch: Partial<Position>) => void;
  updateThesis: (positionId: Id, patch: Partial<Thesis>) => void;
  addAssumption: (positionId: Id, input: NewAssumption) => void;
  updateAssumption: (id: Id, patch: Partial<Assumption>) => void;
  loadSampleData: () => void;
  clearAll: () => void;
};

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function applyTrade(position: Position, trade: NewTrade): Position {
  const held = position.quantity ?? 0;
  if (trade.side === 'sell') {
    return { ...position, quantity: Math.max(held - trade.quantity, 0) };
  }
  const quantity = held + trade.quantity;
  const cost = held * (position.averageCost ?? 0) + trade.quantity * trade.price;
  return { ...position, quantity, averageCost: cost / quantity };
}

const emptyData: PortfolioData = {
  positions: [],
  theses: [],
  assumptions: [],
  events: [],
  scraps: [],
  trades: [],
  dismissedSuggestionIds: [],
  checkItems: [],
};

export const usePortfolioStore = create<PortfolioData & PortfolioActions>((set) => ({
  ...emptyData,
  addPosition: (input) =>
    set((state) => {
      const position: Position = {
        id: createId('pos'),
        ticker: input.ticker,
        name: input.name,
        quantity: input.quantity,
        averageCost: input.averageCost,
        currentPrice: input.currentPrice,
        priceUpdatedAt: input.currentPrice === null ? null : today(),
        conviction: input.conviction,
        targetWeight: input.targetWeight,
        tolerance: input.tolerance,
      };
      const thesis: Thesis = {
        id: createId('thesis'),
        positionId: position.id,
        reason: input.reason,
        breakConditions: input.breakConditions,
        lastCheckedAt: today(),
        status: 'valid',
      };
      const assumption: Assumption = {
        id: createId('asm'),
        thesisId: thesis.id,
        content: input.assumption,
        stages: [],
        currentStage: 0,
        deadline: null,
        status: 'valid',
      };
      return {
        positions: [...state.positions, position],
        theses: [...state.theses, thesis],
        assumptions: [...state.assumptions, assumption],
      };
    }),
  addEvent: (input) =>
    set((state) => ({
      events: [...state.events, { ...input, id: createId('evt'), check: null }],
    })),
  dismissSuggestion: (id) =>
    set((state) => ({ dismissedSuggestionIds: [...state.dismissedSuggestionIds, id] })),
  addCheckItem: (input) =>
    set((state) => ({
      checkItems: [...state.checkItems, { ...input, id: createId('chk') }],
    })),
  removeCheckItem: (id) =>
    set((state) => ({ checkItems: state.checkItems.filter((item) => item.id !== id) })),
  addScrap: (input) =>
    set((state) => ({
      scraps: [...state.scraps, { ...input, id: createId('scrap'), savedAt: today() }],
    })),
  addTrade: (input) =>
    set((state) => ({
      trades: [...state.trades, { ...input, id: createId('trade'), date: today() }],
      positions: state.positions.map((position) =>
        position.id === input.positionId ? applyTrade(position, input) : position,
      ),
    })),
  checkEvent: (id, result, note) =>
    set((state) => ({
      events: state.events.map((event) =>
        event.id === id ? { ...event, check: { checkedAt: today(), result, note } } : event,
      ),
    })),
  checkThesis: (positionId) =>
    set((state) => ({
      theses: state.theses.map((thesis) =>
        thesis.positionId === positionId ? { ...thesis, lastCheckedAt: today() } : thesis,
      ),
    })),
  updatePosition: (id, patch) =>
    set((state) => ({
      positions: state.positions.map((position) =>
        position.id === id ? { ...position, ...patch } : position,
      ),
    })),
  updateThesis: (positionId, patch) =>
    set((state) => ({
      theses: state.theses.map((thesis) =>
        thesis.positionId === positionId ? { ...thesis, ...patch } : thesis,
      ),
    })),
  addAssumption: (positionId, input) =>
    set((state) => {
      const thesis = state.theses.find((item) => item.positionId === positionId);
      if (!thesis) return state;
      return {
        assumptions: [...state.assumptions, { ...input, id: createId('asm'), thesisId: thesis.id }],
      };
    }),
  updateAssumption: (id, patch) =>
    set((state) => ({
      assumptions: state.assumptions.map((assumption) =>
        assumption.id === id ? { ...assumption, ...patch } : assumption,
      ),
    })),
  loadSampleData: () =>
    set({
      positions: sample.positions,
      theses: sample.theses,
      assumptions: sample.assumptions,
      events: sample.events,
      scraps: sample.scraps,
      trades: sample.trades,
    }),
  clearAll: () => set(emptyData),
}));
