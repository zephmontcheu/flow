import json
from typing import Any
from src.agents.base import BaseAgent
from src.models.db_models import Agent

class CustomAgent(BaseAgent):
    def __init__(self, agent: Agent):
        # Maps creativity 0-100 to temperature 0.0-1.0
        temperature = agent.creativity / 100.0 if agent.creativity is not None else 0.0
        super().__init__(model_name=agent.llm_model, temperature=temperature)
        self.agent_config = agent

    def run(self, input_data: dict[str, Any]) -> dict[str, Any]:
        """Runs the custom agent with the user's defined system prompt and skills."""
        
        # Load skills to append to system prompt
        skills = []
        if self.agent_config.skills:
            try:
                skills = json.loads(self.agent_config.skills)
            except json.JSONDecodeError:
                pass
        
        skills_str = "\n".join([f"- {s}" for s in skills]) if skills else "None"
        
        system_prompt = (
            f"{self.agent_config.system_prompt}\n\n"
            f"You have the following special skills:\n{skills_str}\n\n"
        )
        
        if "file_path" in input_data and "current_content" in input_data:
            system_prompt += (
                "You are currently acting in a DEVELOPER role. "
                "You must output ONLY the complete source code for the file, "
                "without markdown formatting or code blocks."
            )
            user_prompt = (
                f"Requirements:\n{input_data.get('requirements', '')}\n\n"
                f"Plan:\n{input_data.get('plan', '')}\n\n"
                f"File Path to implement/modify:\n{input_data.get('file_path', '')}\n\n"
                f"Current Content of {input_data.get('file_path', '')}:\n{input_data.get('current_content', '')}\n\n"
                f"Feedback / Compiler / Test Error Logs to address:\n{input_data.get('feedback', '')}"
            )
            generated_text = self._call_llm(system_prompt, user_prompt)
            return {"code": generated_text}
            
        elif "requirements" in input_data and "file_path" not in input_data:
            system_prompt += (
                "You are currently acting in a PLANNER role. "
                "Create a step-by-step implementation plan."
            )
            user_prompt = f"Requirements:\n{input_data.get('requirements', '')}\n"
            generated_text = self._call_llm(system_prompt, user_prompt)
            return {"plan": generated_text}
            
        elif "code_files" in input_data:
            system_prompt += (
                "You are currently acting in a REVIEWER role. "
                "Review the code and provide constructive feedback."
            )
            user_prompt = f"Requirements:\n{input_data.get('requirements', '')}\n\nCode Files:\n{input_data.get('code_files', '')}\n"
            generated_text = self._call_llm(system_prompt, user_prompt)
            return {"feedback": generated_text}
            
        else:
            system_prompt += "Act as a general assistant."
            user_prompt = str(input_data)
            generated_text = self._call_llm(system_prompt, user_prompt)
            return {"output": generated_text}
