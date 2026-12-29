import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import type { Group, Mesh } from 'three'
import { DEFAULT_CHARACTER } from '../characters/registry'
import type { AnimationState } from '../characters/types'
import { takenSpot } from '../game/seat'
import { partnerPose, partnerTrack, updateNearness, usePartner } from '../stores/partner'
import { motion } from '../stores/player'
import { useSession } from '../stores/session'
import { floorAt, SEATS } from '../world/layout'
import { Avatar, placeAvatar } from './Avatar'

export function PartnerPlayer() {
  const characterId = useSession((s) => s.partner?.characterId ?? DEFAULT_CHARACTER)
  const group = useRef<Group>(null)
  const body = useRef<Group>(null)
  const shadow = useRef<Mesh>(null)
  const animation = useRef<AnimationState>({ name: 'idle', speed: 0, vy: 0 })

  useFrame(() => {
    const pose = usePartner.getState().online ? partnerTrack.read(Date.now()) : null
    if (group.current) group.current.visible = pose !== null
    partnerPose.visible = pose !== null
    const resting = pose?.name === 'sit' || pose?.name === 'lie'
    partnerPose.sitter = pose && resting ? takenSpot(pose, pose.name === 'lie', SEATS) : null
    partnerPose.solid = pose !== null && pose.name !== 'hug' && !(resting && pose.y - floorAt(pose.x, pose.z, pose.y) > 0.2)
    if (!pose) return updateNearness(Infinity, false)
    partnerPose.x = pose.x
    partnerPose.y = pose.y
    partnerPose.z = pose.z
    animation.current = pose
    placeAvatar({ group, body, shadow }, pose)
    updateNearness(Math.hypot(pose.x - motion.x, pose.y - motion.y, pose.z - motion.z), !resting && pose.name !== 'jump')
  })

  return <Avatar characterId={characterId} animation={animation} group={group} body={body} shadow={shadow} />
}
