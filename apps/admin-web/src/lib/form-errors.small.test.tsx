import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError, type AxiosResponse } from "axios";
import { useForm } from "react-hook-form";
import { describe, expect, test } from "vitest";
import { showApiError } from "./form-errors";
import { TextField } from "@/components/TextField";

const refusing = (...fields: string[]) =>
  new AxiosError("", "", undefined, undefined, {
    data: {
      error: { code: "invalid_input", message: "", fields: fields.map((field) => ({ field })) },
    },
  } as AxiosResponse);

const save = async (error: unknown) => {
  const Form = () => {
    const { register, handleSubmit, setError, formState } = useForm({
      defaultValues: { name: "", tags: "" },
    });
    const { name, tags, root } = formState.errors;
    const submit = handleSubmit(() => {
      showApiError(error, ["name", "tags"], setError);
    });

    return (
      <form onSubmit={(event) => void submit(event)}>
        <TextField label={"Name"} error={name?.message} {...register("name")} />

        <TextField label={"Tags"} error={tags?.message} {...register("tags")} />

        <p data-testid={"root"}>{root?.message}</p>

        <button type={"submit"}>{"Save"}</button>
      </form>
    );
  };
  render(<Form />);
  await userEvent.click(screen.getByRole("button"));
};

describe("showApiError", () => {
  test("shows a refused field at that field only", async () => {
    await save(refusing("name"));

    expect(screen.getByLabelText("Name")).toBeInvalid();
    expect(screen.getByLabelText("Name")).toHaveAccessibleDescription(/保存できません/);
    expect(screen.getByLabelText("Tags")).toBeValid();
    expect(screen.getByLabelText("Tags")).not.toHaveAccessibleDescription();
    expect(screen.getByTestId("root")).toBeEmptyDOMElement();
  });

  test("shows an entry of a list at the field of the list", async () => {
    await save(refusing("tags.1"));

    expect(screen.getByLabelText("Tags")).toBeInvalid();
    expect(screen.getByLabelText("Name")).toBeValid();
  });

  test.each([
    ["a field that the form does not have", refusing("names")],
    ["no field", new AxiosError()],
  ])("shows a failure of %s above the form", async (_, error) => {
    await save(error);

    expect(screen.getByTestId("root")).not.toBeEmptyDOMElement();
    expect(screen.getByLabelText("Name")).toBeValid();
  });
});
