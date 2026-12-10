"use client";

import { Button } from "@workspace/ui/components/button";
import { ButtonGroup } from "@workspace/ui/components/button-group";
import {
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
} from "@workspace/ui/components/combobox";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { useRoomSwitcher } from "@/hooks/use-room-switcher";

export function RoomNavigation({ roomCode }: { roomCode: string }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const {
    search,
    setSearch,
    rooms,
    status,
    loading,
    viewport,
    loadTrigger,
    loadMore,
  } = useRoomSwitcher(open);

  return (
    <div className="col-span-full">
      <Combobox
        open={open}
        onOpenChange={setOpen}
        items={rooms.map((room) => room.room_code)}
        filter={null}
        value={roomCode}
        inputValue={search}
        onInputValueChange={(value, details) => {
          if (details.reason === "input-change") setSearch(value);
        }}
        onValueChange={(code) => {
          if (!code) return;
          setOpen(false);
          if (code !== roomCode)
            router.push(`/rooms/${encodeURIComponent(code)}`);
        }}
      >
        <ButtonGroup aria-label="Room navigation">
          <Button
            variant="outline"
            size="sm"
            className="rounded-full"
            nativeButton={false}
            render={<Link href="/rooms" />}
          >
            <ArrowLeft />
            Rooms
          </Button>
          <ComboboxTrigger
            aria-label="Switch rooms"
            render={
              <Button
                variant="outline"
                size="icon-sm"
                className="rounded-full"
              />
            }
          />
        </ButtonGroup>
        <ComboboxContent className="w-[max(var(--anchor-width),18rem)] min-w-0">
          <ComboboxInput
            aria-label="Search your rooms"
            placeholder="Search rooms by name or code…"
            maxLength={120}
            showTrigger={false}
          />
          <div
            ref={viewport}
            className="max-h-64 overflow-y-auto overscroll-contain"
          >
            <ComboboxList className="max-h-none overflow-visible">
              {(code: string) => {
                const room = rooms.find((item) => item.room_code === code);
                return (
                  <ComboboxItem key={code} value={code}>
                    <span className="min-w-0">
                      <span className="block truncate">{room?.room_name}</span>
                      <span className="block text-xs text-muted-foreground">
                        {code}
                      </span>
                    </span>
                  </ComboboxItem>
                );
              }}
            </ComboboxList>
            {loading && (
              <p
                role="status"
                className="p-3 text-center text-sm text-muted-foreground"
              >
                Loading rooms…
              </p>
            )}
            {!loading && status === "Exhausted" && rooms.length === 0 && (
              <p
                role="status"
                className="p-3 text-center text-sm text-muted-foreground"
              >
                No rooms found.
              </p>
            )}
            {status === "CanLoadMore" && (
              <div ref={loadTrigger} className="p-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full"
                  onClick={loadMore}
                >
                  Load more rooms
                </Button>
              </div>
            )}
          </div>
        </ComboboxContent>
      </Combobox>
    </div>
  );
}
