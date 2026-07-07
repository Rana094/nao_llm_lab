# -*- coding: utf-8 -*-
# nao_listener.py
# Run inside NAO robot with Python 2.7

from naoqi import ALProxy
import socket
import time

NAO_IP = "127.0.0.1"
PORT = 9559

LISTEN_HOST = "0.0.0.0"
LISTEN_PORT = 9999

AUDIO_DIR = "/home/nao/bangla_audio/"

posture = ALProxy("ALRobotPosture", NAO_IP, PORT)
motion = ALProxy("ALMotion", NAO_IP, PORT)
player = ALProxy("ALAudioPlayer", NAO_IP, PORT)


def play_audio(filename):
    audio_path = AUDIO_DIR + filename
    print("Playing:", audio_path)
    player.playFile(audio_path)
    time.sleep(0.3)


def execute_command(command):
    command = command.strip()
    print("Command received:", command)

    motion_commands = [
        "do_forward",
        "do_back",
        "do_left",
        "do_right",
        "do_stop",
        "do_right_hand",
        "do_left_hand",
        "do_salute",
    ]

    if command in motion_commands:
        try:
            motion.wakeUp()
        except Exception as e:
            print("WakeUp warning:", e)

    # SIT
    if command == "confirm_sit":
        play_audio("confirm_sit.mp3")

    elif command == "do_sit":
        play_audio("ok_sit.mp3")
        posture.goToPosture("Sit", 0.8)

    elif command == "cancel_sit":
        play_audio("cancel.mp3")

    # STAND
    elif command == "confirm_stand":
        play_audio("confirm_stand.mp3")

    elif command == "do_stand":
        play_audio("ok_stand.mp3")
        posture.goToPosture("Stand", 0.8)

    elif command == "cancel_stand":
        play_audio("cancel.mp3")

    # FORWARD
    elif command == "confirm_forward":
        play_audio("confirm_forward.mp3")

    elif command == "do_forward":
        play_audio("ok_forward.mp3")
        motion.moveTo(0.8, 0, 0)

    elif command == "cancel_forward":
        play_audio("cancel.mp3")

    # BACK
    elif command == "confirm_back":
        play_audio("confirm_back.mp3")

    elif command == "do_back":
        play_audio("ok_back.mp3")
        motion.moveTo(-0.3, 0, 0)

    elif command == "cancel_back":
        play_audio("cancel.mp3")

    # LEFT
    elif command == "confirm_left":
        play_audio("confirm_left.mp3")

    elif command == "do_left":
        play_audio("ok_left.mp3")
        motion.moveTo(0, 0, 1.57)

    elif command == "cancel_left":
        play_audio("cancel.mp3")

    # RIGHT
    elif command == "confirm_right":
        play_audio("confirm_right.mp3")

    elif command == "do_right":
        play_audio("ok_right.mp3")
        motion.moveTo(0, 0, -1.57)

    elif command == "cancel_right":
        play_audio("cancel.mp3")

    # STOP
    elif command == "confirm_stop":
        play_audio("confirm_stop.mp3")

    elif command == "do_stop":
        play_audio("ok_stop.mp3")
        motion.stopMove()

    # RIGHT HAND
    elif command == "confirm_right_hand":
        play_audio("confirm_right_hand.mp3")

    elif command == "do_right_hand":
        play_audio("ok_right_hand.mp3")

        motion.setAngles("RShoulderPitch", -0.5, 0.2)
        motion.setAngles("RElbowRoll", 1.2, 0.2)

        for i in range(3):
            motion.setAngles("RWristYaw", 1.0, 0.3)
            time.sleep(0.4)
            motion.setAngles("RWristYaw", -1.0, 0.3)
            time.sleep(0.4)

        posture.goToPosture("Stand", 0.8)

    elif command == "cancel_right_hand":
        play_audio("cancel.mp3")

    # LEFT HAND
    elif command == "confirm_left_hand":
        play_audio("confirm_left_hand.mp3")

    elif command == "do_left_hand":
        play_audio("ok_left_hand.mp3")

        motion.setAngles("LShoulderPitch", -0.5, 0.2)
        motion.setAngles("LElbowRoll", -1.2, 0.2)

        for i in range(3):
            motion.setAngles("LWristYaw", 1.0, 0.3)
            time.sleep(0.4)
            motion.setAngles("LWristYaw", -1.0, 0.3)
            time.sleep(0.4)

        posture.goToPosture("Stand", 0.8)

    elif command == "cancel_left_hand":
        play_audio("cancel.mp3")

    # SALUTE
    elif command == "confirm_salute":
        play_audio("confirm_salute.mp3")

    elif command == "do_salute":
        play_audio("ok_salute.mp3")

        posture.goToPosture("Stand", 0.8)

        motion.setAngles("RShoulderPitch", -1.49, 0.15)
        motion.setAngles("RShoulderRoll", -0.61, 0.15)
        motion.setAngles("RElbowYaw", -0.31, 0.15)
        motion.setAngles("RElbowRoll", 1.47, 0.15)
        motion.setAngles("RWristYaw", 0.40, 0.15)

        time.sleep(2)
        posture.goToPosture("Stand", 0.8)

    elif command == "cancel_salute":
        play_audio("cancel.mp3")

    # REST
    elif command == "confirm_rest":
        play_audio("confirm_rest.mp3")

    elif command == "do_rest":
        play_audio("ok_rest.mp3")
        motion.rest()

    elif command == "cancel_rest":
        play_audio("cancel.mp3")

    # SIMPLE
    elif command == "hello":
        play_audio("hello.mp3")

    elif command == "name":
        play_audio("name.mp3")

    elif command == "startup":
        play_audio("startup.mp3")

    else:
        play_audio("unknown.mp3")


server = socket.socket(socket.AF_INET, socket.SOCK_STREAM)
server.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
server.bind((LISTEN_HOST, LISTEN_PORT))
server.listen(5)

print("NAO listener running on port", LISTEN_PORT)

while True:
    client, addr = server.accept()
    try:
        data = client.recv(1024)
        command = data.decode("utf-8").strip()

        execute_command(command)

        client.send("OK\n")
    except Exception as e:
        import traceback
        print("ERROR OCCURRED:")
        traceback.print_exc()
        client.send("ERROR\n")
    finally:
        client.close()