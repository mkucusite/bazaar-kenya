import { supabase } from "@/integrations/supabase/client";

/** Phone numbers on profiles are private, so each person reads only their own. */
export const myPhone = async (): Promise<string> => {
  const { data } = await supabase.rpc("my_phone" as any);
  return (data as unknown as string) || "";
};
