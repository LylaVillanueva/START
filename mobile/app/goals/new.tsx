import { useRouter } from "expo-router";
import { GoalForm } from "../../src/features/goals/GoalForm";
import { createGoal } from "../../src/database/repositories/goal-repository";
import { feedback } from "../../src/lib/feedback";
import { haptic } from "../../src/lib/haptics";

export default function NewGoalScreen() {
  const router = useRouter();
  return (
    <GoalForm
      submitLabel="Create goal"
      onSubmit={async (input) => {
        const id = await createGoal(input);
        haptic.success();
        feedback.show({ title: "Goal created", message: "Set points aside whenever you're ready." });
        router.replace(`/goals/${id}`);
      }}
    />
  );
}
