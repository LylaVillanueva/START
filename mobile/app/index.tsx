import { Redirect } from "expo-router";
import { useAppState } from "../src/lib/app-state";

export default function Index() {
  const onboarded = useAppState((state) => state.onboarded);
  return <Redirect href={onboarded ? "/plan" : "/welcome"} />;
}
