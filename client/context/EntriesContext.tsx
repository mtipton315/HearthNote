import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export interface Entry {
  id: string;
  date: string;
  headline?: string;
  content: string;
  photos: string[];
  createdAt: string;
  updatedAt: string;
}

interface EntriesContextType {
  entries: Entry[];
  isLoading: boolean;
  addEntry: (content: string, photos: string[], date?: string, headline?: string) => Promise<Entry>;
  updateEntry: (id: string, content: string, photos: string[], headline?: string) => Promise<void>;
  deleteEntry: (id: string) => Promise<void>;
  getEntryByDate: (date: string) => Entry | undefined;
  getEntryById: (id: string) => Entry | undefined;
  refreshEntries: () => Promise<void>;
  getDatesWithEntries: () => string[];
  clearAllEntries: () => Promise<void>;
}

const EntriesContext = createContext<EntriesContextType | undefined>(undefined);

const ENTRIES_STORAGE_KEY = "@hearth_entries";

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2);
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

export function EntriesProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadEntries = async () => {
    try {
      const stored = await AsyncStorage.getItem(ENTRIES_STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        setEntries(parsed.sort((a: Entry, b: Entry) => 
          new Date(b.date).getTime() - new Date(a.date).getTime()
        ));
      }
    } catch (error) {
      console.error("Failed to load entries:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveEntries = async (newEntries: Entry[]) => {
    try {
      await AsyncStorage.setItem(ENTRIES_STORAGE_KEY, JSON.stringify(newEntries));
    } catch (error) {
      console.error("Failed to save entries:", error);
    }
  };

  useEffect(() => {
    loadEntries();
  }, []);

  const addEntry = async (content: string, photos: string[], date?: string, headline?: string): Promise<Entry> => {
    const now = new Date().toISOString();
    const entryDate = date || formatDate(new Date());
    
    const newEntry: Entry = {
      id: generateId(),
      date: entryDate,
      headline: headline || "",
      content,
      photos,
      createdAt: now,
      updatedAt: now,
    };

    const updatedEntries = [newEntry, ...entries].sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
    
    setEntries(updatedEntries);
    await saveEntries(updatedEntries);
    
    return newEntry;
  };

  const updateEntry = async (id: string, content: string, photos: string[], headline?: string) => {
    const updatedEntries = entries.map((entry) =>
      entry.id === id
        ? { ...entry, content, photos, headline: headline ?? entry.headline, updatedAt: new Date().toISOString() }
        : entry
    );
    
    setEntries(updatedEntries);
    await saveEntries(updatedEntries);
  };

  const deleteEntry = async (id: string) => {
    const updatedEntries = entries.filter((entry) => entry.id !== id);
    setEntries(updatedEntries);
    await saveEntries(updatedEntries);
  };

  const getEntryByDate = (date: string): Entry | undefined => {
    return entries.find((entry) => entry.date === date);
  };

  const getEntryById = (id: string): Entry | undefined => {
    return entries.find((entry) => entry.id === id);
  };

  const getDatesWithEntries = (): string[] => {
    return entries.map((entry) => entry.date);
  };

  const refreshEntries = async () => {
    setIsLoading(true);
    await loadEntries();
  };

  const clearAllEntries = async () => {
    setEntries([]);
    await AsyncStorage.removeItem(ENTRIES_STORAGE_KEY);
  };

  return (
    <EntriesContext.Provider
      value={{
        entries,
        isLoading,
        addEntry,
        updateEntry,
        deleteEntry,
        getEntryByDate,
        getEntryById,
        refreshEntries,
        getDatesWithEntries,
        clearAllEntries,
      }}
    >
      {children}
    </EntriesContext.Provider>
  );
}

export function useEntries() {
  const context = useContext(EntriesContext);
  if (context === undefined) {
    throw new Error("useEntries must be used within an EntriesProvider");
  }
  return context;
}
