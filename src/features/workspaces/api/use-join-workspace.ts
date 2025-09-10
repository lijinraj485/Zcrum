import { useMutation, useQueryClient } from "@tanstack/react-query";
import { InferRequestType ,InferResponseType} from "hono";
import {client} from "@/lib/rpc"
import { toast } from "sonner";

type ResponseType=InferResponseType<typeof client.api.workspaces[":workspaceId"]["join"]["$post"],200>
type RequestType=InferRequestType<typeof client.api.workspaces[":workspaceId"]["join"]["$post"]>
export const useJoinWorkspace=()=>{
    const queryClient=useQueryClient();
    const mutation=useMutation<
    ResponseType,Error,RequestType
    >({
        mutationFn:async({param,json})=>{
            const responce=await client.api.workspaces[":workspaceId"]["join"]["$post"]({param,json})
            if(!responce.ok){
                throw new Error("Failed to join")
            }

            return await responce.json();
        },
        onSuccess:({data})=>{
            toast.success("Joined Workspace");
            queryClient.invalidateQueries({queryKey:["workspaces"]})
            queryClient.invalidateQueries({queryKey:["workspace",data.$id]})
        },
        onError:()=>{
            toast.error("Failed to join");
        }
    })
    return mutation;
}